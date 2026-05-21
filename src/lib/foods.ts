import { FoodItem } from '@/types'

export const FOOD_DATABASE: FoodItem[] = [
  { name: 'Rice', calories_per_serving: 206, serving_size: '1 cup cooked', aliases: ['rice', 'white rice', 'steamed rice', 'cup rice'] },
  { name: 'Egg', calories_per_serving: 78, serving_size: '1 large egg', aliases: ['egg', 'eggs', 'boiled egg', 'fried egg', 'scrambled egg'] },
  { name: 'Bread Slice', calories_per_serving: 79, serving_size: '1 slice', aliases: ['bread', 'bread slice', 'toast', 'white bread'] },
  { name: 'Banana', calories_per_serving: 89, serving_size: '1 medium', aliases: ['banana', 'bananas'] },
  { name: 'Milk Tea', calories_per_serving: 60, serving_size: '1 cup', aliases: ['milk tea', 'tea', 'kiri tea', 'plain tea', 'cup tea'] },
  { name: 'Chicken Curry', calories_per_serving: 280, serving_size: '1 serving (150g)', aliases: ['chicken curry', 'chicken', 'kukul mas'] },
  { name: 'Fish Curry', calories_per_serving: 200, serving_size: '1 serving (150g)', aliases: ['fish curry', 'fish', 'malu curry'] },
  { name: 'Parippu', calories_per_serving: 230, serving_size: '1 cup', aliases: ['parippu', 'dhal', 'dal', 'lentil', 'lentils'] },
  { name: 'Kottu', calories_per_serving: 550, serving_size: '1 plate', aliases: ['kottu', 'kottu roti', 'kottu rotti'] },
  { name: 'Fried Rice', calories_per_serving: 300, serving_size: '1 cup', aliases: ['fried rice', 'fry rice'] },
  { name: 'Roti', calories_per_serving: 100, serving_size: '1 piece', aliases: ['roti', 'rotti', 'pol roti', 'coconut roti'] },
  { name: 'String Hoppers', calories_per_serving: 65, serving_size: '1 piece', aliases: ['string hoppers', 'string hopper', 'indiappa', 'idiyappam'] },
  { name: 'Pittu', calories_per_serving: 200, serving_size: '1 serving (2 pieces)', aliases: ['pittu', 'pitu'] },
  { name: 'Vadai', calories_per_serving: 110, serving_size: '1 piece', aliases: ['vadai', 'vade', 'vadei', 'lentil doughnut'] },
  { name: 'Samosa', calories_per_serving: 130, serving_size: '1 piece', aliases: ['samosa', 'samosas'] },
  { name: 'Idli', calories_per_serving: 40, serving_size: '1 piece', aliases: ['idli', 'idly'] },
  { name: 'Dosa', calories_per_serving: 120, serving_size: '1 piece', aliases: ['dosa', 'dosai', 'thosai'] },
  { name: 'Coconut Sambal', calories_per_serving: 80, serving_size: '2 tbsp', aliases: ['coconut sambal', 'pol sambol', 'sambol'] },
  { name: 'Milk', calories_per_serving: 60, serving_size: '100ml', aliases: ['milk', 'kiri'] },
  { name: 'Mango', calories_per_serving: 99, serving_size: '1 medium', aliases: ['mango', 'amba'] },
  { name: 'Apple', calories_per_serving: 95, serving_size: '1 medium', aliases: ['apple'] },
  { name: 'Yogurt', calories_per_serving: 100, serving_size: '1 cup', aliases: ['yogurt', 'curd', 'dahi'] },
]

export function findFood(query: string): FoodItem | null {
  const q = query.toLowerCase().trim()
  return FOOD_DATABASE.find(food =>
    food.aliases.some(alias => q.includes(alias) || alias.includes(q))
  ) ?? null
}

export function getFoodCalories(foodName: string, quantity: number): number {
  const food = findFood(foodName)
  if (!food) return 0
  return Math.round(food.calories_per_serving * quantity)
}
