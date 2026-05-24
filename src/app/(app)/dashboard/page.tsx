'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getTargetDeficit, calculateBMR, calculateTDEE } from '@/lib/calculations'
import { Profile, FoodLog, ExerciseLog } from '@/types'
import Link from 'next/link'
import { Settings, Plus, Droplets, Moon, Dumbbell, Scale, ChevronRight, Utensils, Activity } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { findFood } from '@/lib/foods'
import WeeklyChart from '@/components/WeeklyChart'

const CARBS_TARGET = 150
const FAT_TARGET = 50
const FIBER_TARGET = 30
const WATER_GOAL = 8

function getMacros(logs: FoodLog[]) {
  let p = 0, c = 0, f = 0, fi = 0
  for (const log of logs) {
    const food = findFood(log.food_name)
    if (food) {
      const q = log.quantity
      p += (food.protein_g ?? 0) * q
      c += (food.carbs_g ?? 0) * q
      f += (food.fat_g ?? 0) * q
      fi += (food.fiber_g ?? 0) * q
    }
  }
  return { protein: Math.round(p), carbs: Math.round(c), fat: Math.round(f), fiber: Math.round(fi) }
}

function MacroBar({ label, value, target, color }: { label: string; value: number; target: number; color: string }) {
  const pct = Math.min(100, (value / target) * 100)
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-500">{label}</span>
        <span className="font-medium text-gray-700">
          {value}<span className="text-gray-400">/{target}g</span>
        </span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </div>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [todayFood, setTodayFood] = useState<FoodLog[]>([])
  const [todayExercise, setTodayExercise] = useState<ExerciseLog[]>([])
  const [latestWeight, setLatestWeight] = useState<number | null>(null)
  const [weekStartWeight, setWeekStartWeight] = useState<number | null>(null)
  const [water, setWater] = useState(0)
  const [loading, setLoading] = useState(true)
  const [fabOpen, setFabOpen] = useState(false)

  const supabase = createClient()

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const today = new Date().toISOString().split('T')[0]
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString()

    const [profileRes, foodRes, exerciseRes, weightRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('food_logs').select('*').eq('user_id', user.id).gte('logged_at', today),
      supabase.from('exercise_logs').select('*').eq('user_id', user.id).gte('logged_at', today),
      supabase.from('weight_logs').select('weight, logged_at').eq('user_id', user.id).gte('logged_at', weekAgo).order('logged_at', { ascending: true }),
    ])

    setProfile(profileRes.data)
    setTodayFood(foodRes.data ?? [])
    setTodayExercise(exerciseRes.data ?? [])

    const weights = weightRes.data ?? []
    if (weights.length > 0) {
      setLatestWeight(weights[weights.length - 1].weight)
      setWeekStartWeight(weights[0].weight)
    } else if (profileRes.data?.current_weight) {
      setLatestWeight(profileRes.data.current_weight)
    }

    setLoading(false)
  }, [supabase])

  useEffect(() => { loadData() }, [loadData])

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]
    const stored = localStorage.getItem(`fitbot_water_${today}`)
    setWater(stored ? parseInt(stored) : 0)
  }, [])

  function addWater() {
    if (water >= WATER_GOAL) return
    const today = new Date().toISOString().split('T')[0]
    const newVal = water + 1
    localStorage.setItem(`fitbot_water_${today}`, String(newVal))
    setWater(newVal)
  }

  function removeWater() {
    if (water <= 0) return
    const today = new Date().toISOString().split('T')[0]
    const newVal = water - 1
    localStorage.setItem(`fitbot_water_${today}`, String(newVal))
    setWater(newVal)
  }

  // Manual food target from profile; falls back to 1700 if column not yet added
  const dailyFoodTarget = profile?.daily_calorie_target ?? 1700
  const proteinTarget = profile?.protein_target ?? 180

  // Compute TDEE only for deficit estimate — not used as the food target
  let tdee = 0
  if (profile?.current_weight && profile?.height_cm && profile?.age && profile?.gender) {
    const bmr = calculateBMR(profile.current_weight, profile.height_cm, profile.age, profile.gender)
    tdee = calculateTDEE(bmr, profile.activity_level)
  }

  const targetDeficit = getTargetDeficit(profile?.weekly_goal ?? 0.5)
  const foodCalories = todayFood.reduce((s, f) => s + f.calories, 0)
  const exerciseCalories = todayExercise.reduce((s, e) => s + e.calories_burned, 0)
  const caloriesLeft = dailyFoodTarget - foodCalories
  const isOverTarget = foodCalories > dailyFoodTarget
  // Only meaningful once food has been logged; otherwise shows TDEE which is misleading
  const estimatedDeficit =
    tdee > 0 && foodCalories > 0
      ? Math.max(0, tdee - foodCalories + exerciseCalories)
      : null
  const macros = getMacros(todayFood)
  const firstName = profile?.full_name?.split(' ')[0] ?? 'there'

  const weightLostThisWeek =
    weekStartWeight && latestWeight && weekStartWeight > latestWeight
      ? parseFloat((weekStartWeight - latestWeight).toFixed(1))
      : null

  const weightToGoal =
    latestWeight && profile?.goal_weight
      ? parseFloat((latestWeight - profile.goal_weight).toFixed(1))
      : null

  const weightProgressPct =
    weekStartWeight && latestWeight && profile?.goal_weight && weekStartWeight > profile.goal_weight
      ? Math.min(100, Math.max(0, ((weekStartWeight - latestWeight) / (weekStartWeight - profile.goal_weight)) * 100))
      : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-gray-300 text-sm">Loading…</div>
      </div>
    )
  }

  const todayStr = new Date().toLocaleDateString('en', { month: 'long', day: 'numeric' })

  return (
    <div className="px-4 pt-6 pb-28 space-y-3">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <p className="text-xs text-gray-400">{getGreeting()}</p>
          <h1 className="text-xl font-bold text-gray-900">Hey, {firstName}!</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">{todayStr}</span>
          <Link href="/settings">
            <div className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center">
              <Settings size={16} className="text-gray-500" />
            </div>
          </Link>
        </div>
      </motion.div>

      {/* Profile setup prompt */}
      {!profile?.height_cm && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <Link href="/settings">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-center gap-3">
              <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center">
                <Settings size={14} className="text-amber-600" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-amber-800 text-sm">Complete your profile</p>
                <p className="text-amber-600 text-xs">Add height, weight & goal to calculate targets</p>
              </div>
              <ChevronRight size={16} className="text-amber-400" />
            </div>
          </Link>
        </motion.div>
      )}

      {/* Food / Nutrition Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl p-4 shadow-sm"
      >
        <div className="flex items-center justify-between mb-3">
          <p className="font-semibold text-gray-800">Nutrition</p>
          <Link href="/food">
            <span className="text-xs text-emerald-600 font-medium flex items-center gap-0.5">
              Add <Plus size={12} />
            </span>
          </Link>
        </div>

        {/* Calorie bar */}
        <div className="flex items-end gap-4 mb-4">
          <div>
            <p className="text-3xl font-bold text-gray-900">{foodCalories}</p>
            <p className="text-xs text-gray-400">of {dailyFoodTarget} kcal</p>
          </div>
          <div className="flex-1 mb-1">
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span className={isOverTarget ? 'text-red-400 font-medium' : ''}>
                {isOverTarget ? `${Math.abs(caloriesLeft)} over` : `${caloriesLeft} left`}
              </span>
              {exerciseCalories > 0 && <span>+{exerciseCalories} burned</span>}
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${isOverTarget ? 'bg-red-400' : 'bg-emerald-400'}`}
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, (foodCalories / dailyFoodTarget) * 100)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
            {estimatedDeficit !== null && (
              <div className="mt-1.5 space-y-0.5">
                <p className="text-xs text-gray-400">
                  Est. deficit:{' '}
                  <span className={`font-medium ${estimatedDeficit > 1500 ? 'text-amber-500' : 'text-emerald-600'}`}>
                    {estimatedDeficit} kcal
                  </span>
                </p>
                {estimatedDeficit > 1500 && (
                  <p className="text-xs text-amber-500">⚠ Deficit may be too aggressive</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Macro bars */}
        <div className="space-y-2">
          <MacroBar label="Protein" value={macros.protein} target={proteinTarget} color="bg-blue-400" />
          <MacroBar label="Carbs" value={macros.carbs} target={CARBS_TARGET} color="bg-orange-400" />
          <MacroBar label="Fat" value={macros.fat} target={FAT_TARGET} color="bg-yellow-400" />
          <MacroBar label="Fiber" value={macros.fiber} target={FIBER_TARGET} color="bg-green-400" />
        </div>
      </motion.div>

      {/* Weight + Workout Grid */}
      <div className="grid grid-cols-2 gap-3">
        {/* Weight Card */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Link href="/weight" className="block h-full">
            <div className="bg-white rounded-2xl p-4 shadow-sm h-full">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Scale size={14} className="text-purple-600" />
                </div>
                <p className="text-xs font-semibold text-gray-600">Weight</p>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {latestWeight ?? profile?.current_weight ?? '–'}
              </p>
              <p className="text-xs text-gray-400">kg current</p>
              {profile?.goal_weight && (
                <>
                  <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-purple-400 rounded-full transition-all duration-700"
                      style={{ width: `${Math.max(4, weightProgressPct)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {weightToGoal !== null && weightToGoal > 0
                      ? `${weightToGoal}kg to goal`
                      : `Goal: ${profile.goal_weight}kg`}
                  </p>
                </>
              )}
              {weightLostThisWeek !== null && (
                <p className="text-xs text-emerald-600 font-medium mt-1">↓ {weightLostThisWeek}kg this week</p>
              )}
            </div>
          </Link>
        </motion.div>

        {/* Workout Card */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Link href="/exercise" className="block h-full">
            <div className="bg-white rounded-2xl p-4 shadow-sm h-full">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Dumbbell size={14} className="text-blue-600" />
                </div>
                <p className="text-xs font-semibold text-gray-600">Workout</p>
              </div>
              <p className="text-2xl font-bold text-gray-900">{exerciseCalories}</p>
              <p className="text-xs text-gray-400">kcal burned</p>
              <p className="text-xs text-gray-500 mt-2">
                {todayExercise.length > 0
                  ? `${todayExercise.length} session${todayExercise.length > 1 ? 's' : ''} today`
                  : 'No workout yet'}
              </p>
              {todayExercise.length > 0 && (
                <div className="mt-1.5 space-y-0.5">
                  {todayExercise.slice(0, 2).map(e => (
                    <p key={e.id} className="text-xs text-gray-400 truncate">• {e.exercise_type} {e.duration_minutes}min</p>
                  ))}
                </div>
              )}
            </div>
          </Link>
        </motion.div>
      </div>

      {/* Weekly Chart */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28 }}
        className="bg-white rounded-2xl p-4 shadow-sm"
      >
        <p className="text-sm font-semibold text-gray-700 mb-3">This Week&apos;s Deficit</p>
        <WeeklyChart targetDeficit={targetDeficit} />
      </motion.div>

      {/* Water Tracker */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32 }}
        className="bg-white rounded-2xl p-4 shadow-sm"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-blue-50 rounded-lg flex items-center justify-center">
              <Droplets size={14} className="text-blue-500" />
            </div>
            <p className="text-sm font-semibold text-gray-800">Water</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={removeWater}
              className="w-6 h-6 rounded-full bg-gray-100 text-gray-400 text-sm font-bold flex items-center justify-center"
            >
              −
            </button>
            <p className="text-sm font-bold text-blue-600">{water}/{WATER_GOAL}</p>
            <button
              onClick={addWater}
              className="w-6 h-6 rounded-full bg-blue-100 text-blue-500 text-sm font-bold flex items-center justify-center"
            >
              +
            </button>
          </div>
        </div>
        <div className="flex gap-1.5">
          {Array.from({ length: WATER_GOAL }).map((_, i) => (
            <button
              key={i}
              onClick={i < water ? removeWater : addWater}
              className={`flex-1 h-8 rounded-xl flex items-center justify-center transition-all ${
                i < water ? 'bg-blue-100' : 'bg-gray-100'
              }`}
            >
              <Droplets
                size={13}
                className={i < water ? 'text-blue-500' : 'text-gray-300'}
                fill={i < water ? 'currentColor' : 'none'}
              />
            </button>
          ))}
        </div>
        <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-blue-400 rounded-full"
            animate={{ width: `${(water / WATER_GOAL) * 100}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
      </motion.div>

      {/* Sleep Placeholder */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.36 }}
        className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3"
      >
        <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center">
          <Moon size={18} className="text-indigo-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-800">Sleep Tracker</p>
          <p className="text-xs text-gray-400">Coming soon</p>
        </div>
      </motion.div>

      {/* FAB */}
      <div className="fixed bottom-20 right-4 z-40 flex flex-col items-end gap-2">
        <AnimatePresence>
          {fabOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 8 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col items-end gap-2 mb-1"
            >
              {([
                { href: '/food', label: 'Food', Icon: Utensils, color: 'bg-emerald-500 shadow-emerald-200' },
                { href: '/exercise', label: 'Exercise', Icon: Activity, color: 'bg-blue-500 shadow-blue-200' },
                { href: '/weight', label: 'Weight', Icon: Scale, color: 'bg-purple-500 shadow-purple-200' },
              ] as const).map(({ href, label, Icon, color }) => (
                <Link key={href} href={href} onClick={() => setFabOpen(false)}>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-600 bg-white shadow-sm rounded-full px-2.5 py-1">
                      {label}
                    </span>
                    <div className={`w-10 h-10 ${color} rounded-full flex items-center justify-center shadow-lg`}>
                      <Icon size={17} className="text-white" />
                    </div>
                  </div>
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          onClick={() => setFabOpen(!fabOpen)}
          className="w-14 h-14 bg-purple-600 rounded-full flex items-center justify-center shadow-xl shadow-purple-200"
          whileTap={{ scale: 0.92 }}
        >
          <motion.div animate={{ rotate: fabOpen ? 45 : 0 }} transition={{ duration: 0.2 }}>
            <Plus size={24} className="text-white" />
          </motion.div>
        </motion.button>
      </div>
    </div>
  )
}
