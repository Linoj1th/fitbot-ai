import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { calculateBMR, calculateTDEE, calculateDailyTarget } from '@/lib/calculations'
import { findFood } from '@/lib/foods'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { message } = await req.json()

  await supabase.from('chat_messages').insert({
    user_id: user.id,
    role: 'user',
    content: message,
  })

  const apiKey = process.env.OPENROUTER_API_KEY
  const model = process.env.OPENROUTER_MODEL || 'openai/gpt-3.5-turbo'

  if (!apiKey) {
    const mockReply = getMockResponse(message)
    await supabase.from('chat_messages').insert({
      user_id: user.id,
      role: 'assistant',
      content: mockReply,
    })
    return NextResponse.json({ reply: mockReply, demo: true })
  }

  try {
    const today = new Date().toISOString().split('T')[0]

    const [profileRes, foodRes, exerciseRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('food_logs').select('*').eq('user_id', user.id).gte('logged_at', today),
      supabase.from('exercise_logs').select('*').eq('user_id', user.id).gte('logged_at', today),
    ])

    const profile = profileRes.data
    const foods = foodRes.data ?? []
    const exercises = exerciseRes.data ?? []

    // Use manual daily_calorie_target if set; fall back to TDEE-based computation
    let dailyTarget = profile?.daily_calorie_target ?? 1700
    const proteinTarget = profile?.protein_target ?? 180
    if (!profile?.daily_calorie_target && profile?.current_weight && profile?.height_cm && profile?.age && profile?.gender) {
      const bmr = calculateBMR(profile.current_weight, profile.height_cm, profile.age, profile.gender)
      const tdee = calculateTDEE(bmr, profile.activity_level)
      dailyTarget = calculateDailyTarget(tdee, profile.weekly_goal ?? 0.5)
    }

    // Compute macros from food logs using the food database
    let totalProtein = 0, totalCarbs = 0, totalFat = 0, totalFiber = 0
    for (const log of foods) {
      const food = findFood(log.food_name)
      if (food) {
        totalProtein += (food.protein_g ?? 0) * log.quantity
        totalCarbs += (food.carbs_g ?? 0) * log.quantity
        totalFat += (food.fat_g ?? 0) * log.quantity
        totalFiber += (food.fiber_g ?? 0) * log.quantity
      }
    }

    const foodCalories = foods.reduce((s, f) => s + f.calories, 0)
    const exerciseCalories = exercises.reduce((s, e) => s + e.calories_burned, 0)
    const netCalories = foodCalories - exerciseCalories

    const systemPrompt = `You are FitBot, a helpful weight loss assistant.
User profile: ${profile?.current_weight ?? 87}kg current weight, goal ${profile?.goal_weight ?? 75}kg, daily calorie target ${dailyTarget} kcal.
Macro targets: Protein ${proteinTarget}g, Carbs 200g, Fat 65g, Fiber 30g.
Today's food logged: ${JSON.stringify(foods.map(f => ({ name: f.food_name, qty: f.quantity, cal: f.calories })))}
Today's macros: Protein ${Math.round(totalProtein)}g/180g, Carbs ${Math.round(totalCarbs)}g/200g, Fat ${Math.round(totalFat)}g/65g, Fiber ${Math.round(totalFiber)}g/30g.
Today's exercise: ${JSON.stringify(exercises.map(e => ({ type: e.exercise_type, min: e.duration_minutes, burned: e.calories_burned })))}
Calories in: ${foodCalories} kcal, Burned: ${exerciseCalories} kcal, Net: ${netCalories} kcal, Deficit: ${Math.max(0, dailyTarget - netCalories)} kcal.

Give short, friendly, motivational responses. Include macro info when relevant. Use emojis sparingly.`

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://fitbot.vercel.app',
        'X-Title': 'FitBot',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
        max_tokens: 400,
      }),
    })

    if (!response.ok) {
      throw new Error(`OpenRouter error: ${response.status}`)
    }

    const data = await response.json()
    const reply = data.choices?.[0]?.message?.content ?? 'Sorry, I could not process that.'

    await supabase.from('chat_messages').insert({
      user_id: user.id,
      role: 'assistant',
      content: reply,
    })

    return NextResponse.json({ reply })
  } catch (err) {
    console.error('OpenRouter error:', err)
    const fallback = 'Sorry, AI is temporarily unavailable. Please try again later.'
    return NextResponse.json({ reply: fallback, error: true })
  }
}

function getMockResponse(message: string): string {
  const lower = message.toLowerCase()

  if (lower.includes('status') || lower.includes('today')) {
    return '📊 Demo mode: Check your Dashboard for today\'s calorie and macro summary (Protein, Carbs, Fat, Fiber targets). Add your OpenRouter API key for AI-powered insights!'
  }
  if (lower.includes('protein') || lower.includes('macro')) {
    return '💪 Demo mode: Check your protein and macro targets in the Food tab. Update targets any time in Settings → Daily Targets. Add your OpenRouter API key for personalised advice!'
  }
  if (lower.includes('walk') || lower.includes('cycl') || lower.includes('run')) {
    return '🏃 Demo mode: Exercise received! Head to the Workout tab to log it and see calories burned. AI features unlock with your OpenRouter API key.'
  }
  if (lower.includes('ate') || lower.includes('eat') || lower.includes('had') || lower.includes('drank')) {
    return '🍽️ Demo mode: Food received! Head to the Food tab to log it and track calories, protein, carbs, fat and fiber. OpenRouter API key enables automatic AI parsing.'
  }

  return '🤖 Demo mode: Message received. Add your OpenRouter API key in .env.local to enable real AI. Use the Food, Exercise, and Weight tabs to log data manually!'
}
