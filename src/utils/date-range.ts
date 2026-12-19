import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  endOfYear,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
} from 'date-fns'

export type DatePreset =
  | 'today'
  | 'week'
  | 'month'
  | 'year'
  | 'all'
  | 'custom'

export interface DateRange {
  from: string | null
  to: string | null
}

function toIsoDay(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function resolveDateRange(
  preset: DatePreset,
  customFrom?: string,
  customTo?: string,
): DateRange {
  const now = new Date()

  switch (preset) {
    case 'today':
      return { from: toIsoDay(startOfDay(now)), to: toIsoDay(endOfDay(now)) }
    case 'week':
      return {
        from: toIsoDay(startOfWeek(now, { weekStartsOn: 1 })),
        to: toIsoDay(endOfWeek(now, { weekStartsOn: 1 })),
      }
    case 'month':
      return {
        from: toIsoDay(startOfMonth(now)),
        to: toIsoDay(endOfMonth(now)),
      }
    case 'year':
      return {
        from: toIsoDay(startOfYear(now)),
        to: toIsoDay(endOfYear(now)),
      }
    case 'custom':
      return {
        from: customFrom || null,
        to: customTo || null,
      }
    case 'all':
    default:
      return { from: null, to: null }
  }
}

export function isDateInRange(value: string, range: DateRange): boolean {
  const day = value.slice(0, 10)
  if (range.from && day < range.from) return false
  if (range.to && day > range.to) return false
  return true
}

export function daysAgoIso(days: number): string {
  return toIsoDay(subDays(new Date(), days))
}
