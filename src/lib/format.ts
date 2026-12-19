import { format, parseISO } from 'date-fns'

const currencyFormatter = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const numberFormatter = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value)
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

export function formatPercent(value: number | null): string {
  if (value === null || Number.isNaN(value)) return '—'
  return `${formatNumber(value)}%`
}

export function formatWeightGrams(value: number | undefined): string {
  if (value === undefined || value === null) return '—'
  return `${formatNumber(value)} g`
}

export function formatDate(value: string): string {
  try {
    return format(parseISO(value), 'dd MMM yyyy')
  } catch {
    return value
  }
}

export function formatDateTime(value: string): string {
  try {
    return format(parseISO(value), 'dd MMM yyyy HH:mm')
  } catch {
    return value
  }
}
