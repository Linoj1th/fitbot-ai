'use client'

import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { createClient } from '@/lib/supabase/client'
import { calculateBMR, calculateTDEE } from '@/lib/calculations'

interface WeeklyChartProps {
  targetDeficit: number
}

type DayData = { day: string; deficit: number }

// Returns the 7 days of the current Mon–Sun calendar week
function getCurrentWeekDays(): { dateStr: string; dayLabel: string }[] {
  const today = new Date()
  const dow = today.getDay() // 0 = Sun, 1 = Mon, …
  const offsetToMonday = dow === 0 ? -6 : 1 - dow
  const monday = new Date(today)
  monday.setDate(today.getDate() + offsetToMonday)
  monday.setHours(0, 0, 0, 0)

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return {
      dateStr: d.toISOString().split('T')[0],        // "2026-05-19"
      dayLabel: d.toLocaleDateString('en', { weekday: 'short' }), // "Mon"
    }
  })
}

export default function WeeklyChart({ targetDeficit }: WeeklyChartProps) {
  const [data, setData] = useState<DayData[]>([])
  const [loading, setLoading] = useState(true)
  const [tdeeLabel, setTdeeLabel] = useState(0)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const weekDays = getCurrentWeekDays()
      const weekStart = weekDays[0].dateStr                          // "2026-05-19"
      const weekEnd   = weekDays[6].dateStr + 'T23:59:59.999Z'      // "2026-05-25T23:59:59.999Z"

      // Fetch profile + logs in parallel
      const [profileRes, foodRes, exerciseRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('food_logs')
          .select('logged_at, calories')
          .eq('user_id', user.id)
          .gte('logged_at', weekStart)
          .lte('logged_at', weekEnd),
        supabase.from('exercise_logs')
          .select('logged_at, calories_burned')
          .eq('user_id', user.id)
          .gte('logged_at', weekStart)
          .lte('logged_at', weekEnd),
      ])

      // Compute TDEE from profile
      const profile = profileRes.data
      let tdee = 0
      if (profile?.current_weight && profile?.height_cm && profile?.age && profile?.gender) {
        const bmr = calculateBMR(profile.current_weight, profile.height_cm, profile.age, profile.gender)
        tdee = calculateTDEE(bmr, profile.activity_level)
      }
      setTdeeLabel(tdee)

      const foods     = foodRes.data     ?? []
      const exercises = exerciseRes.data ?? []

      const chartData: DayData[] = weekDays.map(({ dateStr, dayLabel }) => {
        const foodCal = foods
          .filter(f => f.logged_at.startsWith(dateStr))
          .reduce((s, f) => s + f.calories, 0)

        const exCal = exercises
          .filter(e => e.logged_at.startsWith(dateStr))
          .reduce((s, e) => s + e.calories_burned, 0)

        // Only show a deficit for days that actually have food logged.
        // Days with no food logged (including future days) show 0.
        const deficit = tdee > 0 && foodCal > 0
          ? Math.max(0, tdee - foodCal + exCal)
          : 0

        return { day: dayLabel, deficit }
      })

      setData(chartData)
      setLoading(false)
    }
    load()
  }, [])

  const containerClass = 'h-56 min-h-[220px]'

  if (loading) {
    return (
      <div className={`${containerClass} flex items-center justify-center text-gray-300 text-sm`}>
        Loading…
      </div>
    )
  }

  const hasAnyData = data.some(d => d.deficit > 0)

  if (!hasAnyData) {
    return (
      <div className={`${containerClass} flex flex-col items-center justify-center gap-1`}>
        <p className="text-gray-300 text-sm">No food logged this week yet</p>
        {tdeeLabel === 0 && (
          <p className="text-gray-300 text-xs">Complete your profile to enable TDEE calculation</p>
        )}
      </div>
    )
  }

  return (
    <div className={containerClass}>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} barSize={24} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <XAxis
            dataKey="day"
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis hide />
          <Tooltip
            formatter={(v) => [`${v} kcal`, 'Deficit']}
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              border: 'none',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            }}
          />
          {targetDeficit > 0 && (
            <ReferenceLine
              y={targetDeficit}
              stroke="#10b981"
              strokeDasharray="3 3"
            />
          )}
          <Bar dataKey="deficit" fill="#10b981" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
