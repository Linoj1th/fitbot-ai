import { FoodItem } from '@/types'

export const FOOD_DATABASE: FoodItem[] = [
  { name: 'Rice', calories_per_serving: 206, serving_size: '1 cup cooked', protein_g: 4.3, carbs_g: 45, fat_g: 0.4, fiber_g: 0.6, aliases: ['rice', 'white rice', 'steamed rice', 'cup rice'] },
  { name: 'Egg', calories_per_serving: 78, serving_size: '1 large egg', protein_g: 6, carbs_g: 0.6, fat_g: 5, fiber_g: 0, aliases: ['egg', 'eggs', 'boiled egg', 'fried egg', 'scrambled egg'] },
  { name: 'Bread Slice', calories_per_serving: 79, serving_size: '1 slice', protein_g: 2.7, carbs_g: 14, fat_g: 1, fiber_g: 0.6, aliases: ['bread', 'bread slice', 'toast', 'white bread'] },
  { name: 'Banana', calories_per_serving: 89, serving_size: '1 medium', protein_g: 1.3, carbs_g: 23, fat_g: 0.4, fiber_g: 2.6, aliases: ['banana', 'bananas'] },
  { name: 'Milk Tea', calories_per_serving: 60, serving_size: '1 cup', protein_g: 1.5, carbs_g: 7, fat_g: 2, fiber_g: 0, aliases: ['milk tea', 'tea', 'kiri tea', 'plain tea', 'cup tea'] },
  { name: 'Chicken Curry', calories_per_serving: 280, serving_size: '1 serving (150g)', protein_g: 22, carbs_g: 8, fat_g: 12, fiber_g: 1, aliases: ['chicken curry', 'chicken', 'kukul mas'] },
  { name: 'Fish Curry', calories_per_serving: 200, serving_size: '1 serving (150g)', protein_g: 20, carbs_g: 5, fat_g: 8, fiber_g: 0.5, aliases: ['fish curry', 'fish', 'malu curry'] },
  { name: 'Parippu', calories_per_serving: 230, serving_size: '1 cup', protein_g: 18, carbs_g: 40, fat_g: 1, fiber_g: 8, aliases: ['parippu', 'dhal', 'dal', 'lentil', 'lentils'] },
  { name: 'Kottu', calories_per_serving: 550, serving_size: '1 plate', protein_g: 20, carbs_g: 70, fat_g: 18, fiber_g: 3, aliases: ['kottu', 'kottu roti', 'kottu rotti'] },
  { name: 'Fried Rice', calories_per_serving: 300, serving_size: '1 cup', protein_g: 6, carbs_g: 45, fat_g: 8, fiber_g: 1, aliases: ['fried rice', 'fry rice'] },
  { name: 'Roti', calories_per_serving: 100, serving_size: '1 piece', protein_g: 2.5, carbs_g: 15, fat_g: 3, fiber_g: 1, aliases: ['roti', 'rotti', 'pol roti', 'coconut roti'] },
  { name: 'String Hoppers', calories_per_serving: 65, serving_size: '1 piece', protein_g: 1.5, carbs_g: 12, fat_g: 0.5, fiber_g: 0.3, aliases: ['string hoppers', 'string hopper', 'indiappa', 'idiyappam'] },
  { name: 'Pittu', calories_per_serving: 200, serving_size: '1 serving (2 pieces)', protein_g: 4, carbs_g: 35, fat_g: 3, fiber_g: 2, aliases: ['pittu', 'pitu'] },
  { name: 'Vadai', calories_per_serving: 110, serving_size: '1 piece', protein_g: 4, carbs_g: 12, fat_g: 5, fiber_g: 2, aliases: ['vadai', 'vade', 'vadei', 'lentil doughnut'] },
  { name: 'Samosa', calories_per_serving: 130, serving_size: '1 piece', protein_g: 3, carbs_g: 15, fat_g: 6, fiber_g: 1.5, aliases: ['samosa', 'samosas'] },
  { name: 'Idli', calories_per_serving: 40, serving_size: '1 piece', protein_g: 1.5, carbs_g: 8, fat_g: 0.2, fiber_g: 0.5, aliases: ['idli', 'idly'] },
  { name: 'Dosa', calories_per_serving: 120, serving_size: '1 piece', protein_g: 3, carbs_g: 20, fat_g: 3, fiber_g: 1, aliases: ['dosa', 'dosai', 'thosai'] },
  { name: 'Coconut Sambal', calories_per_serving: 80, serving_size: '2 tbsp', protein_g: 0.5, carbs_g: 3, fat_g: 7, fiber_g: 1.5, aliases: ['coconut sambal', 'pol sambol', 'sambol'] },
  { name: 'Milk', calories_per_serving: 60, serving_size: '100ml', protein_g: 3.4, carbs_g: 5, fat_g: 3.5, fiber_g: 0, aliases: ['milk', 'kiri'] },
  { name: 'Mango', calories_per_serving: 99, serving_size: '1 medium', protein_g: 1.4, carbs_g: 25, fat_g: 0.6, fiber_g: 2.6, aliases: ['mango', 'amba'] },
  { name: 'Apple', calories_per_serving: 95, serving_size: '1 medium', protein_g: 0.5, carbs_g: 25, fat_g: 0.3, fiber_g: 4.4, aliases: ['apple'] },
  { name: 'Yogurt', calories_per_serving: 100, serving_size: '1 cup', protein_g: 10, carbs_g: 11, fat_g: 4, fiber_g: 0, aliases: ['yogurt', 'curd', 'dahi'] },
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
