export const dailyRewards = [10, 15, 20, 25, 30, 40, 100] as const

// The day of the row (1–7) claimed on a local calendar date written as YYYY-MM-DD.
export type DailyClaim = { date: string; day: number }
export type DailyOffer = { day: number; claimable: boolean }

const pad = (value: number) => String(value).padStart(2, '0')

export function localDate(now: Date) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function isLocalDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  return localDate(new Date(year, month - 1, day)) === value
}

function previousDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return localDate(new Date(year, month - 1, day - 1))
}

export function dailyOffer(last: DailyClaim | undefined, today: string): DailyOffer {
  // A claim dated today or later (the clock was turned back) counts as today's.
  if (last && last.date >= today) return { day: last.day, claimable: false }
  if (last && last.date === previousDate(today)) return { day: last.day % dailyRewards.length + 1, claimable: true }
  return { day: 1, claimable: true }
}
