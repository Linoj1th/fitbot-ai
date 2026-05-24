'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { calculateBMR, calculateTDEE, calculateDailyTarget, feetInchesToCm } from '@/lib/calculations'

export default function SettingsPage() {
  const router = useRouter()
  const supabase = createClient()

  const [fullName, setFullName] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState('male')
  const [heightFt, setHeightFt] = useState('5')
  const [heightIn, setHeightIn] = useState('7')
  const [currentWeight, setCurrentWeight] = useState('87')
  const [goalWeight, setGoalWeight] = useState('')
  const [activityLevel, setActivityLevel] = useState('sedentary')
  const [weeklyGoal, setWeeklyGoal] = useState('0.5')
  const [dailyCalorieTarget, setDailyCalorieTarget] = useState('1700')
  const [proteinTarget, setProteinTarget] = useState('180')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [email, setEmail] = useState('')

  const loadProfile = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    setEmail(user.email ?? '')
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (error) {
      console.error('Profile load error:', error)
      return
    }
    if (!data) return

    setFullName(data.full_name ?? '')
    setAge(data.age != null ? String(data.age) : '')
    setGender(data.gender ?? 'male')
    setCurrentWeight(data.current_weight != null ? String(data.current_weight) : '87')
    setGoalWeight(data.goal_weight != null ? String(data.goal_weight) : '')
    setActivityLevel(data.activity_level ?? 'sedentary')

    if (data.weekly_goal != null) setWeeklyGoal(String(data.weekly_goal))
    if (data.daily_calorie_target != null) setDailyCalorieTarget(String(data.daily_calorie_target))
    if (data.protein_target != null) setProteinTarget(String(data.protein_target))

    if (data.height_cm) {
      const totalInches = data.height_cm / 2.54
      setHeightFt(String(Math.floor(totalInches / 12)))
      setHeightIn(String(Math.round(totalInches % 12)))
    }
  }, [supabase])

  useEffect(() => { loadProfile() }, [loadProfile])

  const heightCm = feetInchesToCm(parseInt(heightFt) || 0, parseInt(heightIn) || 0)
  const bmr = age && currentWeight
    ? calculateBMR(parseFloat(currentWeight), heightCm, parseInt(age), gender)
    : 0
  const tdee = bmr ? calculateTDEE(bmr, activityLevel) : 0
  const dailyTarget = tdee ? calculateDailyTarget(tdee, parseFloat(weeklyGoal)) : 0

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setSaving(true)

    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error('User error:', userError)
      alert('Please login again')
      setSaving(false)
      return
    }

    const payload = {
      id: user.id,
      full_name: fullName,
      age: Number(age) || null,
      gender,
      height_cm: Number(heightCm),
      current_weight: Number(currentWeight),
      goal_weight: Number(goalWeight) || null,
      activity_level: activityLevel,
      weekly_goal: Number(weeklyGoal),
      daily_calorie_target: Number(dailyCalorieTarget) || 1700,
      protein_target: Number(proteinTarget) || 180,
      updated_at: new Date().toISOString(),
    }

    console.log('Saving payload:', payload)

    const { error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'id' })

    if (error) {
      console.error('Profile save error:', error)
      alert('Profile save failed: ' + error.message)
    } else {
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      alert('Profile saved successfully')
      await loadProfile()
    }

    setSaving(false)
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const targetOptions = [
    { value: '0.5', label: '0.5 kg/week', deficit: '550 kcal/day', level: '🟢 Gentle' },
    { value: '0.75', label: '0.75 kg/week', deficit: '825 kcal/day', level: '🟡 Moderate' },
    { value: '1', label: '1 kg/week', deficit: '1100 kcal/day', level: '🔴 Aggressive' },
  ]

  return (
    <div className="px-4 pt-6 pb-8 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-400">{email}</p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Personal Info */}
        <div className="card space-y-3">
          <h2 className="font-semibold text-gray-800">Personal Info</h2>
          <div>
            <label className="label">Full Name</label>
            <input
              className="input"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Age</label>
              <input
                type="number"
                className="input"
                value={age}
                onChange={e => setAge(e.target.value)}
                placeholder="e.g. 28"
              />
            </div>
            <div>
              <label className="label">Gender</label>
              <select className="input" value={gender} onChange={e => setGender(e.target.value)}>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Height</label>
            <div className="flex gap-2">
              <div className="flex-1">
                <input
                  type="number"
                  className="input"
                  value={heightFt}
                  onChange={e => setHeightFt(e.target.value)}
                  placeholder="Feet"
                />
                <p className="text-xs text-gray-400 mt-1 text-center">feet</p>
              </div>
              <div className="flex-1">
                <input
                  type="number"
                  className="input"
                  value={heightIn}
                  onChange={e => setHeightIn(e.target.value)}
                  placeholder="Inches"
                  min="0"
                  max="11"
                />
                <p className="text-xs text-gray-400 mt-1 text-center">inches</p>
              </div>
            </div>
            {heightCm > 0 && <p className="text-xs text-gray-400 mt-1">{heightCm} cm</p>}
          </div>
        </div>

        {/* Weight Goals */}
        <div className="card space-y-3">
          <h2 className="font-semibold text-gray-800">Weight Goals</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Current Weight (kg)</label>
              <input
                type="number"
                className="input"
                value={currentWeight}
                onChange={e => setCurrentWeight(e.target.value)}
                step="0.1"
              />
            </div>
            <div>
              <label className="label">Goal Weight (kg)</label>
              <input
                type="number"
                className="input"
                value={goalWeight}
                onChange={e => setGoalWeight(e.target.value)}
                placeholder="e.g. 75"
                step="0.1"
              />
            </div>
          </div>
        </div>

        {/* Activity */}
        <div className="card space-y-3">
          <h2 className="font-semibold text-gray-800">Activity Level</h2>
          <select
            className="input"
            value={activityLevel}
            onChange={e => setActivityLevel(e.target.value)}
          >
            <option value="sedentary">Sedentary (desk job, little exercise)</option>
            <option value="light">Light (1-3 days/week exercise)</option>
            <option value="moderate">Moderate (3-5 days/week)</option>
            <option value="active">Active (6-7 days/week)</option>
            <option value="very_active">Very Active (physical job + gym)</option>
          </select>
        </div>

        {/* Weekly Target */}
        <div className="card space-y-3">
          <h2 className="font-semibold text-gray-800">Weekly Loss Target</h2>
          <div className="space-y-2">
            {targetOptions.map(opt => (
              <label
                key={opt.value}
                className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${
                  weeklyGoal === opt.value
                    ? 'border-emerald-400 bg-emerald-50'
                    : 'border-gray-100 bg-gray-50'
                }`}
              >
                <input
                  type="radio"
                  name="weekly_goal"
                  value={opt.value}
                  checked={weeklyGoal === opt.value}
                  onChange={e => setWeeklyGoal(e.target.value)}
                  className="accent-emerald-500"
                />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-800">{opt.level} — {opt.label}</p>
                  <p className="text-xs text-gray-400">{opt.deficit} deficit</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Daily Targets */}
        <div className="card space-y-3">
          <h2 className="font-semibold text-gray-800">Daily Targets</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Calorie Target (kcal)</label>
              <input
                type="number"
                className="input"
                value={dailyCalorieTarget}
                onChange={e => setDailyCalorieTarget(e.target.value)}
                placeholder="1700"
              />
            </div>
            <div>
              <label className="label">Protein Target (g)</label>
              <input
                type="number"
                className="input"
                value={proteinTarget}
                onChange={e => setProteinTarget(e.target.value)}
                placeholder="180"
              />
            </div>
          </div>
          {tdee > 0 && (
            <p className="text-xs text-gray-400">Your TDEE is ~{tdee} kcal/day. Set your own food target above.</p>
          )}
        </div>

        {/* Calculated Stats */}
        {tdee > 0 && (
          <div className="card bg-emerald-50 border-emerald-100">
            <h3 className="font-semibold text-emerald-800 mb-2">Your Calculated Stats</h3>
            <div className="space-y-1 text-sm">
              <p className="flex justify-between">
                <span className="text-gray-500">BMR</span>
                <span className="font-medium">{bmr} kcal/day</span>
              </p>
              <p className="flex justify-between">
                <span className="text-gray-500">TDEE</span>
                <span className="font-medium">{tdee} kcal/day</span>
              </p>
              <p className="flex justify-between">
                <span className="text-gray-500">Daily Target</span>
                <span className="font-semibold text-emerald-700">{dailyTarget} kcal/day</span>
              </p>
            </div>
          </div>
        )}

        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Profile'}
        </button>
      </form>

      {/* Sign out */}
      <div className="card">
        <button
          onClick={handleSignOut}
          className="w-full text-sm font-semibold text-red-500 py-2"
        >
          Sign Out
        </button>
      </div>
    </div>
  )
}
