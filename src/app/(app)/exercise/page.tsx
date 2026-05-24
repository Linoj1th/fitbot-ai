'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { EXERCISE_DATABASE, calculateExerciseCalories } from '@/lib/exercises'
import { ExerciseLog } from '@/types'

export default function ExercisePage() {
  const [logs, setLogs] = useState<ExerciseLog[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [userWeight, setUserWeight] = useState(87)

  // Form
  const [exerciseType, setExerciseType] = useState('')
  const [duration, setDuration] = useState('30')
  const [intensity, setIntensity] = useState<'low' | 'medium' | 'high'>('medium')
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  const loadLogs = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const today = new Date().toISOString().split('T')[0]
    const [logsRes, profileRes] = await Promise.all([
      supabase.from('exercise_logs').select('*').eq('user_id', user.id).gte('logged_at', today).order('logged_at', { ascending: false }),
      supabase.from('profiles').select('current_weight').eq('id', user.id).single(),
    ])

    setLogs(logsRes.data ?? [])
    if (profileRes.data?.current_weight) setUserWeight(profileRes.data.current_weight)
    setLoading(false)
  }, [supabase])

  useEffect(() => { loadLogs() }, [loadLogs])

  const previewCalories = exerciseType
    ? calculateExerciseCalories(exerciseType, parseInt(duration) || 30, intensity, userWeight)
    : 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const calories = calculateExerciseCalories(exerciseType, parseInt(duration) || 30, intensity, userWeight)

    await supabase.from('exercise_logs').insert({
      user_id: user.id,
      exercise_type: exerciseType,
      intensity,
      duration_minutes: parseInt(duration) || 30,
      calories_burned: calories,
    })

    setExerciseType('')
    setDuration('30')
    setIntensity('medium')
    setShowForm(false)
    setSaving(false)
    loadLogs()
  }

  async function deleteLog(id: string) {
    await supabase.from('exercise_logs').delete().eq('id', id)
    loadLogs()
  }

  const totalBurned = logs.reduce((s, l) => s + l.calories_burned, 0)

  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Exercise</h1>
          <p className="text-sm text-gray-400">Today&apos;s workouts</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-blue-200"
        >
          {showForm ? '✕' : '+'}
        </button>
      </div>

      {/* Total */}
      <div className="card flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-400">Burned today</p>
          <p className="text-2xl font-bold text-blue-500">{totalBurned} <span className="text-sm font-normal text-gray-400">kcal</span></p>
        </div>
        <p className="text-3xl">🔥</p>
      </div>

      {/* MET info */}
      <div className="bg-blue-50 rounded-2xl p-3">
        <p className="text-xs text-blue-600 font-medium">Formula: MET × weight (kg) × time (hours)</p>
        <p className="text-xs text-blue-400 mt-0.5">Your weight: {userWeight} kg</p>
      </div>

      {/* Add form */}
      {showForm && (
        <div className="card border-blue-100 border-2">
          <h3 className="font-semibold text-gray-800 mb-4">Log Exercise</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="label">Exercise Type</label>
              <input
                list="exercise-suggestions"
                className="input"
                placeholder="e.g. Walking, Cycling..."
                value={exerciseType}
                onChange={e => setExerciseType(e.target.value)}
                required
              />
              <datalist id="exercise-suggestions">
                {EXERCISE_DATABASE.map(ex => (
                  <option key={ex.name} value={ex.name} />
                ))}
              </datalist>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Duration (min)</label>
                <input
                  type="number"
                  className="input"
                  value={duration}
                  onChange={e => setDuration(e.target.value)}
                  min="1"
                />
              </div>
              <div>
                <label className="label">Intensity</label>
                <select
                  className="input"
                  value={intensity}
                  onChange={e => setIntensity(e.target.value as typeof intensity)}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            {previewCalories > 0 && (
              <p className="text-sm text-blue-600 font-medium">
                ≈ {previewCalories} kcal burned
              </p>
            )}

            <div className="flex gap-2">
              <button type="submit" className="btn-primary" style={{ background: '#3b82f6' }} disabled={saving}>
                {saving ? 'Saving...' : 'Add Exercise'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Logs */}
      {loading ? (
        <div className="text-center py-8 text-gray-300">Loading…</div>
      ) : logs.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">🏃</p>
          <p className="text-gray-400 text-sm">No exercise logged today.</p>
          <p className="text-gray-300 text-xs mt-1">Tap + to log your workout</p>
        </div>
      ) : (
        <div className="space-y-2">
          {logs.map(log => (
            <div key={log.id} className="card flex justify-between items-center">
              <div>
                <p className="font-medium text-gray-800">{log.exercise_type}</p>
                <p className="text-xs text-gray-400">
                  {log.duration_minutes} min · {log.intensity} intensity
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className="font-semibold text-blue-500">{log.calories_burned} kcal</p>
                <button onClick={() => deleteLog(log.id)} className="text-red-300 hover:text-red-500 text-lg">×</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
