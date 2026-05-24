'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { FOOD_DATABASE, findFood, getFoodCalories } from '@/lib/foods'
import { FoodLog } from '@/types'
import { Plus, X, Utensils, Coffee, Sun, Moon, Cookie, Trash2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const CARBS_TARGET = 150
const FAT_TARGET = 50
const FIBER_TARGET = 30

const MEAL_CONFIG = {
  breakfast: { label: 'Breakfast', Icon: Coffee, color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-100' },
  lunch: { label: 'Lunch', Icon: Sun, color: 'text-orange-500', bg: 'bg-orange-50', border: 'border-orange-100' },
  dinner: { label: 'Dinner', Icon: Moon, color: 'text-indigo-500', bg: 'bg-indigo-50', border: 'border-indigo-100' },
  snack: { label: 'Snack', Icon: Cookie, color: 'text-pink-500', bg: 'bg-pink-50', border: 'border-pink-100' },
} as const

type MealType = keyof typeof MEAL_CONFIG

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

function MacroChip({
  label, value, target, color, bg,
}: { label: string; value: number; target: number; color: string; bg: string }) {
  const pct = Math.min(100, (value / target) * 100)
  return (
    <div className={`${bg} rounded-xl p-2.5 text-center`}>
      <p className={`text-base font-bold ${color}`}>{value}</p>
      <p className="text-[10px] text-gray-500 font-medium">{label}</p>
      <div className="h-1 bg-white/60 rounded-full mt-1.5 overflow-hidden">
        <div className={`h-full rounded-full ${color.replace('text-', 'bg-')}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[9px] text-gray-400 mt-0.5">{target}g target</p>
    </div>
  )
}

export default function FoodPage() {
  const [logs, setLogs] = useState<FoodLog[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [dailyCalorieTarget, setDailyCalorieTarget] = useState(1700)
  const [proteinTarget, setProteinTarget] = useState(180)

  const [foodName, setFoodName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [mealType, setMealType] = useState<MealType>('snack')
  const [customCalories, setCustomCalories] = useState('')
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  const loadLogs = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const today = new Date().toISOString().split('T')[0]
    const [logsRes, profileRes] = await Promise.all([
      supabase.from('food_logs').select('*').eq('user_id', user.id).gte('logged_at', today).order('logged_at', { ascending: false }),
      supabase.from('profiles').select('daily_calorie_target, protein_target').eq('id', user.id).single(),
    ])

    setLogs(logsRes.data ?? [])
    if (profileRes.data?.daily_calorie_target) setDailyCalorieTarget(profileRes.data.daily_calorie_target)
    if (profileRes.data?.protein_target) setProteinTarget(profileRes.data.protein_target)
    setLoading(false)
  }, [supabase])

  useEffect(() => { loadLogs() }, [loadLogs])

  const previewCalories = customCalories
    ? parseInt(customCalories)
    : getFoodCalories(foodName, parseFloat(quantity) || 1)

  const previewMacros = (() => {
    const food = findFood(foodName)
    if (!food) return null
    const q = parseFloat(quantity) || 1
    return {
      protein: Math.round((food.protein_g ?? 0) * q),
      carbs: Math.round((food.carbs_g ?? 0) * q),
      fat: Math.round((food.fat_g ?? 0) * q),
    }
  })()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); return }

    const calories = customCalories
      ? parseInt(customCalories)
      : getFoodCalories(foodName, parseFloat(quantity) || 1)

    await supabase.from('food_logs').insert({
      user_id: user.id,
      food_name: foodName,
      quantity: parseFloat(quantity) || 1,
      calories,
      meal_type: mealType,
    })

    setFoodName('')
    setQuantity('1')
    setCustomCalories('')
    setShowModal(false)
    setSaving(false)
    loadLogs()
  }

  async function deleteLog(id: string) {
    await supabase.from('food_logs').delete().eq('id', id)
    loadLogs()
  }

  const totalCalories = logs.reduce((s, l) => s + l.calories, 0)
  const macros = getMacros(logs)
  const caloriesLeft = dailyCalorieTarget - totalCalories
  const isOverTarget = totalCalories > dailyCalorieTarget

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="px-4 pt-6 pb-28 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Food Log</h1>
            <p className="text-xs text-gray-400">Today&apos;s nutrition</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-emerald-200"
          >
            <Plus size={20} className="text-white" />
          </button>
        </div>

        {/* Summary Card */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className={`text-2xl font-bold ${isOverTarget ? 'text-red-500' : 'text-gray-900'}`}>
                {totalCalories} <span className="text-sm font-normal text-gray-400">/ {dailyCalorieTarget} kcal</span>
              </p>
              <p className={`text-xs ${isOverTarget ? 'text-red-400' : 'text-gray-400'}`}>
                {isOverTarget ? `${Math.abs(caloriesLeft)} kcal over target` : `${caloriesLeft} kcal remaining`}
              </p>
            </div>
            <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
              <Utensils size={18} className="text-orange-500" />
            </div>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mb-3">
            <div
              className={`h-full rounded-full transition-all duration-500 ${isOverTarget ? 'bg-red-400' : 'bg-orange-400'}`}
              style={{ width: `${Math.min(100, (totalCalories / dailyCalorieTarget) * 100)}%` }}
            />
          </div>

          {/* Macro chips */}
          <div className="grid grid-cols-4 gap-2">
            <MacroChip label="Protein" value={macros.protein} target={proteinTarget} color="text-blue-600" bg="bg-blue-50" />
            <MacroChip label="Carbs" value={macros.carbs} target={CARBS_TARGET} color="text-orange-600" bg="bg-orange-50" />
            <MacroChip label="Fat" value={macros.fat} target={FAT_TARGET} color="text-yellow-600" bg="bg-yellow-50" />
            <MacroChip label="Fiber" value={macros.fiber} target={FIBER_TARGET} color="text-green-600" bg="bg-green-50" />
          </div>
        </div>

        {/* Meal sections */}
        {loading ? (
          <div className="text-center py-8 text-gray-300 text-sm">Loading…</div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Utensils size={28} className="text-gray-300" />
            </div>
            <p className="text-gray-400 text-sm">No food logged today</p>
            <p className="text-gray-300 text-xs mt-1">Tap + to add your first meal</p>
          </div>
        ) : (
          (['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map(meal => {
            const mealLogs = logs.filter(l => l.meal_type === meal)
            if (mealLogs.length === 0) return null
            const config = MEAL_CONFIG[meal]
            const { Icon } = config
            const mealTotal = mealLogs.reduce((s, l) => s + l.calories, 0)
            return (
              <motion.div
                key={meal}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl overflow-hidden shadow-sm"
              >
                <div className={`flex items-center justify-between px-4 py-3 ${config.bg} border-b ${config.border}`}>
                  <div className="flex items-center gap-2">
                    <Icon size={15} className={config.color} />
                    <p className={`text-sm font-semibold ${config.color}`}>{config.label}</p>
                  </div>
                  <p className="text-sm font-bold text-gray-700">{mealTotal} kcal</p>
                </div>
                <div className="divide-y divide-gray-50">
                  {mealLogs.map(log => {
                    const food = findFood(log.food_name)
                    const protein = food ? Math.round((food.protein_g ?? 0) * log.quantity) : null
                    return (
                      <div key={log.id} className="flex items-center gap-3 px-4 py-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">{log.food_name}</p>
                          <p className="text-xs text-gray-400">
                            ×{log.quantity} serving{protein ? ` · ${protein}g protein` : ''}
                          </p>
                        </div>
                        <p className="text-sm font-semibold text-gray-700 shrink-0">{log.calories} kcal</p>
                        <button
                          onClick={() => deleteLog(log.id)}
                          className="w-7 h-7 flex items-center justify-center text-gray-300 hover:text-red-400 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </motion.div>
            )
          })
        )}
      </div>

      {/* Add Food Bottom Sheet Modal */}
      <AnimatePresence>
        {showModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="fixed inset-0 bg-black/30 z-40"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl z-50 max-h-[85vh] overflow-y-auto"
            >
              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 bg-gray-200 rounded-full" />
              </div>

              <div className="px-4 pt-3 pb-10">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-bold text-gray-900 text-lg">Add Food</h3>
                  <button
                    onClick={() => setShowModal(false)}
                    className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center"
                  >
                    <X size={16} className="text-gray-500" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Food Name</label>
                    <input
                      list="food-suggestions"
                      className="w-full mt-1.5 px-4 py-3 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 transition"
                      placeholder="e.g. Rice, Egg, Kottu…"
                      value={foodName}
                      onChange={e => setFoodName(e.target.value)}
                      required
                    />
                    <datalist id="food-suggestions">
                      {FOOD_DATABASE.map(f => (
                        <option key={f.name} value={f.name}>{f.serving_size}</option>
                      ))}
                    </datalist>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Servings</label>
                      <input
                        type="number"
                        className="w-full mt-1.5 px-4 py-3 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 transition"
                        value={quantity}
                        onChange={e => setQuantity(e.target.value)}
                        min="0.25"
                        step="0.25"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Meal</label>
                      <select
                        className="w-full mt-1.5 px-4 py-3 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 transition"
                        value={mealType}
                        onChange={e => setMealType(e.target.value as MealType)}
                      >
                        <option value="breakfast">Breakfast</option>
                        <option value="lunch">Lunch</option>
                        <option value="dinner">Dinner</option>
                        <option value="snack">Snack</option>
                      </select>
                    </div>
                  </div>

                  {/* Calorie + macro preview */}
                  {previewCalories > 0 && (
                    <div className="bg-emerald-50 rounded-xl p-3">
                      <p className="text-sm font-bold text-emerald-700">{previewCalories} kcal</p>
                      {previewMacros && (
                        <p className="text-xs text-emerald-600 mt-0.5">
                          P: {previewMacros.protein}g &middot; C: {previewMacros.carbs}g &middot; F: {previewMacros.fat}g
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      Override Calories <span className="text-gray-300 normal-case font-normal">(optional)</span>
                    </label>
                    <input
                      type="number"
                      className="w-full mt-1.5 px-4 py-3 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 transition"
                      placeholder={`Auto: ${previewCalories || 0} kcal`}
                      value={customCalories}
                      onChange={e => setCustomCalories(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-3.5 bg-emerald-500 text-white font-semibold rounded-xl text-sm disabled:opacity-60 transition active:scale-95"
                  >
                    {saving ? 'Adding…' : 'Add Food'}
                  </button>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
