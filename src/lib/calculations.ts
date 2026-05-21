export function calculateBMR(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: string
): number {
  if (gender === 'female') {
    return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age - 161)
  }
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + 5)
}

export function calculateTDEE(bmr: number, activityLevel: string): number {
  const multipliers: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  }
  return Math.round(bmr * (multipliers[activityLevel] ?? 1.2))
}

export function calculateDailyTarget(tdee: number, weeklyTarget: number): number {
  const dailyDeficit = weeklyTarget * 7700 / 7
  return Math.round(tdee - dailyDeficit)
}

export function getTargetDeficit(weeklyTarget: number): number {
  return Math.round((weeklyTarget * 7700) / 7)
}

export function calculateFatLoss(totalDeficit: number): number {
  return parseFloat((totalDeficit / 7700).toFixed(2))
}

export function feetInchesToCm(feet: number, inches: number = 0): number {
  return parseFloat(((feet * 30.48) + (inches * 2.54)).toFixed(1))
}
