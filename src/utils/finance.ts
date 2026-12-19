import type {
  Expense,
  FinancialSummary,
  MonthlyFinancialPoint,
  Payment,
  PaymentStatus,
  ProductEconomics,
  Sale,
  SaleWithPaymentStatus,
} from '@/types'

export function calculateProductEconomics(
  unitSellingPrice: number,
  unitProductionCost: number,
): ProductEconomics {
  const expectedProfit = roundMoney(unitSellingPrice - unitProductionCost)

  if (unitSellingPrice === 0) {
    return {
      expectedProfit,
      profitMargin: null,
    }
  }

  return {
    expectedProfit,
    profitMargin: roundMoney((expectedProfit / unitSellingPrice) * 100),
  }
}

export function calculateSaleTotals(
  quantity: number,
  unitSellingPrice: number,
  unitProductionCost: number,
) {
  const totalRevenue = roundMoney(quantity * unitSellingPrice)
  const totalCost = roundMoney(quantity * unitProductionCost)
  const grossProfit = roundMoney(totalRevenue - totalCost)

  return { totalRevenue, totalCost, grossProfit }
}

export function sumPaymentsForSale(payments: Payment[], saleId: string): number {
  return roundMoney(
    payments
      .filter((payment) => payment.saleId === saleId)
      .reduce((sum, payment) => sum + payment.amount, 0),
  )
}

export function getPaymentStatus(
  totalRevenue: number,
  collectedAmount: number,
): PaymentStatus {
  const collected = roundMoney(collectedAmount)
  const total = roundMoney(totalRevenue)

  if (collected <= 0) return 'Pending'
  if (collected + 0.001 < total) return 'Partially Paid'
  return 'Paid'
}

export function enrichSaleWithPayments(
  sale: Sale,
  payments: Payment[],
): SaleWithPaymentStatus {
  const collectedAmount = sumPaymentsForSale(payments, sale.id)
  const outstandingAmount = roundMoney(
    Math.max(sale.totalRevenue - collectedAmount, 0),
  )

  return {
    ...sale,
    collectedAmount,
    outstandingAmount,
    paymentStatus: getPaymentStatus(sale.totalRevenue, collectedAmount),
  }
}

export function calculateFinancialSummary(
  sales: Sale[],
  payments: Payment[],
  expenses: Expense[],
): FinancialSummary {
  const totalRevenue = roundMoney(
    sales.reduce((sum, sale) => sum + sale.totalRevenue, 0),
  )
  const totalProductionCost = roundMoney(
    sales.reduce((sum, sale) => sum + sale.totalCost, 0),
  )
  const grossProfit = roundMoney(totalRevenue - totalProductionCost)
  const totalExpenses = roundMoney(
    expenses.reduce((sum, expense) => sum + expense.amount, 0),
  )
  const netProfit = roundMoney(grossProfit - totalExpenses)
  const totalCollected = roundMoney(
    payments.reduce((sum, payment) => sum + payment.amount, 0),
  )
  const outstandingPayments = roundMoney(
    Math.max(totalRevenue - totalCollected, 0),
  )

  return {
    totalRevenue,
    totalProductionCost,
    grossProfit,
    totalExpenses,
    netProfit,
    totalCollected,
    outstandingPayments,
  }
}

export function buildMonthlyFinancialSeries(
  sales: Sale[],
  expenses: Expense[],
  months = 6,
): MonthlyFinancialPoint[] {
  const now = new Date()
  const points: MonthlyFinancialPoint[] = []

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const label = date.toLocaleString('en-US', {
      month: 'short',
      year: '2-digit',
    })

    const monthSales = sales.filter((sale) =>
      sale.saleDate.startsWith(monthKey),
    )
    const monthExpenses = expenses.filter((expense) =>
      expense.date.startsWith(monthKey),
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
    const netProfit = roundMoney(grossProfit - expenseTotal)

    points.push({
      month: monthKey,
      label,
      revenue,
      productionCost,
      grossProfit,
      expenses: expenseTotal,
      netProfit,
    })
  }

  return points
}

export function countPaymentStatuses(sales: SaleWithPaymentStatus[]) {
  return sales.reduce(
    (acc, sale) => {
      acc[sale.paymentStatus] += 1
      return acc
    },
    {
      Paid: 0,
      'Partially Paid': 0,
      Pending: 0,
    } as Record<PaymentStatus, number>,
  )
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}
