export interface Profile {
  id: string
  full_name: string | null
  age: number | null
  gender: 'male' | 'female' | 'other' | null
  height_cm: number | null
  current_weight: number | null
  goal_weight: number | null
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
  weekly_goal: number
  daily_calorie_target?: number
  protein_target?: number
  created_at: string
  updated_at: string
}

export interface FoodLog {
  id: string
  user_id: string
  food_name: string
  quantity: number
  unit: string
  calories: number
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  logged_at: string
  created_at: string
}

export interface ExerciseLog {
  id: string
  user_id: string
  exercise_type: string
  intensity: 'low' | 'medium' | 'high'
  duration_minutes: number
  calories_burned: number
  logged_at: string
  created_at: string
}

export interface WeightLog {
  id: string
  user_id: string
  weight: number
  note: string | null
  logged_at: string
  created_at: string
}

export interface ChatMessage {
  id: string
  user_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export interface FoodItem {
  name: string
  calories_per_serving: number
  serving_size: string
  aliases: string[]
  protein_g?: number
  carbs_g?: number
  fat_g?: number
  fiber_g?: number
}

export interface ExerciseItem {
  name: string
  met_low: number
  met_medium: number
  met_high: number
  aliases: string[]
}

export interface DayStats {
  food_calories: number
  exercise_calories: number
  net_calories: number
  deficit: number
  target_deficit: number
}
