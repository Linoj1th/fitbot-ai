'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { WeightLog } from '@/types'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

export default function WeightPage() {
  const [logs, setLogs] = useState<WeightLog[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [weight, setWeight] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [goalWeight, setGoalWeight] = useState<number | null>(null)

  // Tracks whether we've pre-filled the weight input from profile once.
  // Without this, putting 'weight' in loadLogs deps causes an infinite loop:
  // setWeight → loadLogs recreated → useEffect fires → loadLogs runs → setWeight → …
  const weightInitialized = useRef(false)

  const supabase = createClient()

  const loadLogs = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const [logsRes, profileRes] = await Promise.all([
      supabase
        .from('weight_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('logged_at', { ascending: true })
        .limit(30),
      supabase
        .from('profiles')
        .select('goal_weight, current_weight')
        .eq('id', user.id)
        .single(),
    ])

    setLogs(logsRes.data ?? [])
    setGoalWeight(profileRes.data?.goal_weight ?? null)

    // Pre-fill weight input with profile value only on the very first load
    if (!weightInitialized.current && profileRes.data?.current_weight) {
      setWeight(String(profileRes.data.current_weight))
      weightInitialized.current = true
    }

    setLoading(false)
  }, [supabase]) // 'weight' intentionally excluded — see ref above

  useEffect(() => { loadLogs() }, [loadLogs])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error('Auth error:', userError)
      alert('Please login again')
      setSaving(false)
      return
    }

    const weightVal = Number(weight)

    const { error: insertError } = await supabase.from('weight_logs').insert({
      user_id: user.id,
      weight: weightVal,
      logged_at: new Date().toISOString(),
    })

    if (insertError) {
      console.error('Weight log insert error:', insertError)
      alert('Failed to save: ' + insertError.message)
      setSaving(false)
      return
    }

    // Keep profile current_weight in sync
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ current_weight: weightVal })
      .eq('id', user.id)

    if (profileError) console.error('Profile update error:', profileError)

    setNote('')
    setShowForm(false)
    setSaving(false)
    await loadLogs()
  }

  const latestWeight = logs.length > 0 ? logs[logs.length - 1].weight : null
  const firstWeight = logs.length > 0 ? logs[0].weight : null
  const rawDiff = firstWeight && latestWeight ? firstWeight - latestWeight : null
  const totalLost = rawDiff !== null ? rawDiff.toFixed(1) : null

  const chartData = logs.map(l => ({
    date: new Date(l.logged_at).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
    weight: l.weight,
  }))

  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Weight Log</h1>
          <p className="text-sm text-gray-400">Track your progress</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-purple-200"
        >
          {showForm ? '✕' : '+'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="card text-center">
          <p className="text-xl font-bold text-purple-600">{latestWeight ?? '–'}</p>
          <p className="text-xs text-gray-400">Current (kg)</p>
        </div>
        <div className="card text-center">
          <p className="text-xl font-bold text-emerald-600">{goalWeight ?? '–'}</p>
          <p className="text-xs text-gray-400">Goal (kg)</p>
        </div>
        <div className="card text-center">
          <p className="text-xl font-bold text-blue-600">
            {totalLost !== null
              ? parseFloat(totalLost) > 0
                ? `-${totalLost}`
                : `+${Math.abs(parseFloat(totalLost))}`
              : '–'}
          </p>
          <p className="text-xs text-gray-400">Lost (kg)</p>
        </div>
      </div>

      {/* Chart */}
      {logs.length > 1 && (
        <div className="card">
          <p className="text-sm font-semibold text-gray-700 mb-3">Weight Trend</p>
          <div style={{ height: 160 }}>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={chartData}>
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 9, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={['dataMin - 1', 'dataMax + 1']}
                  tick={{ fontSize: 9, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                  width={30}
                />
                <Tooltip
                  formatter={(v) => [`${v} kg`, 'Weight']}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  dot={{ fill: '#8b5cf6', r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Add form */}
      {showForm && (
        <div className="card border-purple-100 border-2">
          <h3 className="font-semibold text-gray-800 mb-4">Log Weight</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="label">Weight (kg)</label>
              <input
                type="number"
                className="input"
                placeholder="e.g. 86.5"
                value={weight}
                onChange={e => setWeight(e.target.value)}
                step="0.1"
                required
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="btn-primary"
                style={{ background: '#8b5cf6' }}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Weight'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Log list */}
      {loading ? (
        <div className="text-center py-8 text-gray-300">Loading…</div>
      ) : logs.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">⚖️</p>
          <p className="text-gray-400 text-sm">No weight logged yet.</p>
          <p className="text-gray-300 text-xs mt-1">Tap + to add your weight</p>
        </div>
      ) : (
        <div className="space-y-2">
          {[...logs].reverse().map(log => (
            <div key={log.id} className="card flex justify-between items-center">
              <p className="font-medium text-gray-800">{log.weight} kg</p>
              <p className="text-xs text-gray-400">
                {new Date(log.logged_at).toLocaleDateString('en', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
