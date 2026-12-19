import type {
  Expense,
  ExpenseCategory,
  Payment,
  PaymentMethod,
  Sale,
} from '@/types'
import type { DateRange } from '@/utils/date-range'
import { isDateInRange } from '@/utils/date-range'
import { roundMoney } from '@/utils/finance'

export interface AnalyticsMetrics {
  totalRevenue: number
  totalCollected: number
  outstandingAmount: number
  productionCosts: number
  grossProfit: number
  additionalExpenses: number
  netProfit: number
  numberOfSales: number
  averageSaleValue: number
}

export interface TimeSeriesPoint {
  key: string
  label: string
  revenue: number
  collected: number
  expenses: number
  grossProfit: number
  netProfit: number
}

export interface ProductPerformanceRow {
  productId: string
  productName: string
  quantitySold: number
  revenue: number
  productionCost: number
  grossProfit: number
}

export interface CategoryBreakdownRow {
  category: string
  amount: number
}

export interface MethodBreakdownRow {
  method: PaymentMethod
  amount: number
  count: number
}

export interface OutstandingSaleRow {
  saleId: string
  productName: string
  customerName?: string
  saleDate: string
  totalRevenue: number
  collectedAmount: number
  outstandingAmount: number
}

export function filterByDateRange<T>(
  items: T[],
  getDate: (item: T) => string,
  range: DateRange,
): T[] {
  return items.filter((item) => isDateInRange(getDate(item), range))
}

export function calculateAnalyticsMetrics(
  sales: Sale[],
  payments: Payment[],
  expenses: Expense[],
): AnalyticsMetrics {
  const totalRevenue = roundMoney(
    sales.reduce((sum, sale) => sum + sale.totalRevenue, 0),
  )
  const productionCosts = roundMoney(
    sales.reduce((sum, sale) => sum + sale.totalCost, 0),
  )
  const grossProfit = roundMoney(totalRevenue - productionCosts)
  const additionalExpenses = roundMoney(
    expenses.reduce((sum, expense) => sum + expense.amount, 0),
  )
  const netProfit = roundMoney(grossProfit - additionalExpenses)
  const totalCollected = roundMoney(
    payments.reduce((sum, payment) => sum + payment.amount, 0),
  )
  const outstandingAmount = roundMoney(
    Math.max(totalRevenue - totalCollected, 0),
  )
  const numberOfSales = sales.length
  const averageSaleValue =
    numberOfSales === 0 ? 0 : roundMoney(totalRevenue / numberOfSales)

  return {
    totalRevenue,
    totalCollected,
    outstandingAmount,
    productionCosts,
    grossProfit,
    additionalExpenses,
    netProfit,
    numberOfSales,
    averageSaleValue,
  }
}

function monthKey(value: string): string {
  return value.slice(0, 7)
}

function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number)
  const date = new Date(year, month - 1, 1)
  return date.toLocaleString('en-US', { month: 'short', year: '2-digit' })
}

export function buildAnalyticsTimeSeries(
  sales: Sale[],
  payments: Payment[],
  expenses: Expense[],
): TimeSeriesPoint[] {
  const keys = new Set<string>()
  for (const sale of sales) keys.add(monthKey(sale.saleDate))
  for (const payment of payments) keys.add(monthKey(payment.paymentDate))
  for (const expense of expenses) keys.add(monthKey(expense.date))

  if (keys.size === 0) return []

  return [...keys]
    .sort((a, b) => a.localeCompare(b))
    .map((key) => {
      const monthSales = sales.filter((sale) =>
        sale.saleDate.startsWith(key),
      )
      const monthPayments = payments.filter((payment) =>
        payment.paymentDate.startsWith(key),
      )
      const monthExpenses = expenses.filter((expense) =>
        expense.date.startsWith(key),
      )

      const revenue = roundMoney(
        monthSales.reduce((sum, sale) => sum + sale.totalRevenue, 0),
      )
      const productionCost = roundMoney(
        monthSales.reduce((sum, sale) => sum + sale.totalCost, 0),
      )
      const grossProfit = roundMoney(revenue - productionCost)
      const expenseTotal = roundMoney(
        monthExpenses.reduce((sum, expense) => sum + expense.amount, 0),
      )
      const collected = roundMoney(
        monthPayments.reduce((sum, payment) => sum + payment.amount, 0),
      )

      return {
        key,
        label: monthLabel(key),
        revenue,
        collected,
        expenses: expenseTotal,
        grossProfit,
        netProfit: roundMoney(grossProfit - expenseTotal),
      }
    })
}

export function buildProductPerformance(sales: Sale[]): ProductPerformanceRow[] {
  const map = new Map<string, ProductPerformanceRow>()

  for (const sale of sales) {
    const existing = map.get(sale.productId)
    if (!existing) {
      map.set(sale.productId, {
        productId: sale.productId,
        productName: sale.productNameSnapshot,
        quantitySold: sale.quantity,
        revenue: sale.totalRevenue,
        productionCost: sale.totalCost,
        grossProfit: sale.grossProfit,
      })
      continue
    }

    existing.quantitySold += sale.quantity
    existing.revenue = roundMoney(existing.revenue + sale.totalRevenue)
    existing.productionCost = roundMoney(
      existing.productionCost + sale.totalCost,
    )
    existing.grossProfit = roundMoney(existing.grossProfit + sale.grossProfit)
  }

  return [...map.values()].sort((a, b) => b.revenue - a.revenue)
}

export function buildExpenseCategoryBreakdown(
  expenses: Expense[],
): CategoryBreakdownRow[] {
  const map = new Map<string, number>()

  for (const expense of expenses) {
    const current = map.get(expense.category) ?? 0
    map.set(expense.category, roundMoney(current + expense.amount))
  }

  return [...map.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
}

export function buildPaymentMethodBreakdown(
  payments: Payment[],
): MethodBreakdownRow[] {
  const map = new Map<PaymentMethod, MethodBreakdownRow>()

  for (const payment of payments) {
    const existing = map.get(payment.paymentMethod)
    if (!existing) {
      map.set(payment.paymentMethod, {
        method: payment.paymentMethod,
        amount: payment.amount,
        count: 1,
      })
      continue
    }
    existing.amount = roundMoney(existing.amount + payment.amount)
    existing.count += 1
  }

  return [...map.values()].sort((a, b) => b.amount - a.amount)
}

export function buildOutstandingSalesReport(
  sales: Sale[],
  payments: Payment[],
): OutstandingSaleRow[] {
  return sales
    .map((sale) => {
      const collectedAmount = roundMoney(
        payments
          .filter((payment) => payment.saleId === sale.id)
          .reduce((sum, payment) => sum + payment.amount, 0),
      )
      const outstandingAmount = roundMoney(
        Math.max(sale.totalRevenue - collectedAmount, 0),
      )

      return {
        saleId: sale.id,
        productName: sale.productNameSnapshot,
        customerName: sale.customerName,
        saleDate: sale.saleDate,
        totalRevenue: sale.totalRevenue,
        collectedAmount,
        outstandingAmount,
      }
    })
    .filter((row) => row.outstandingAmount > 0.001)
    .sort((a, b) => b.outstandingAmount - a.outstandingAmount)
}

export function sumExpensesInPeriod(
  expenses: Expense[],
  predicate: (expense: Expense) => boolean,
): number {
  return roundMoney(
    expenses
      .filter(predicate)
      .reduce((sum, expense) => sum + expense.amount, 0),
  )
}

export type { ExpenseCategory }
