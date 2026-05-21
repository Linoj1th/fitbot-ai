import { ExerciseItem } from '@/types'

export const EXERCISE_DATABASE: ExerciseItem[] = [
  {
    name: 'Walking',
    met_low: 2.8,
    met_medium: 3.5,
    met_high: 4.3,
    aliases: ['walking', 'walk', 'walked', 'stroll'],
  },
  {
    name: 'Cycling',
    met_low: 4.0,
    met_medium: 8.0,
    met_high: 10.0,
    aliases: ['cycling', 'cycle', 'cycling', 'bike', 'biking', 'bicycle'],
  },
  {
    name: 'Running',
    met_low: 7.0,
    met_medium: 9.8,
    met_high: 11.0,
    aliases: ['running', 'run', 'jogging', 'jog'],
  },
  {
    name: 'Swimming',
    met_low: 5.8,
    met_medium: 7.0,
    met_high: 9.8,
    aliases: ['swimming', 'swim'],
  },
  {
    name: 'Strength Training',
    met_low: 3.5,
    met_medium: 5.0,
    met_high: 6.0,
    aliases: ['strength training', 'weights', 'gym', 'weight training', 'lifting'],
  },
]

export function findExercise(query: string): ExerciseItem | null {
  const q = query.toLowerCase().trim()
  return EXERCISE_DATABASE.find(ex =>
    ex.aliases.some(alias => q.includes(alias) || alias.includes(q))
  ) ?? null
}

export function calculateExerciseCalories(
  exerciseName: string,
  durationMinutes: number,
  intensity: 'low' | 'medium' | 'high',
  weightKg: number
): number {
  const exercise = findExercise(exerciseName)
  if (!exercise) return Math.round(durationMinutes * 5)

  const met =
    intensity === 'low'
      ? exercise.met_low
      : intensity === 'high'
      ? exercise.met_high
      : exercise.met_medium

  const hours = durationMinutes / 60
  return Math.round(met * weightKg * hours)
}
