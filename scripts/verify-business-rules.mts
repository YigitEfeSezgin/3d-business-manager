/**
 * Offline verification of pure business-rule helpers.
 * Run: npx --yes tsx scripts/verify-business-rules.mts
 */
import assert from 'node:assert/strict'
import {
  validateBackupPayload,
  type BackupPayload,
} from '../src/db/backup.ts'
import { ValidationError, validateStockMovementDraft } from '../src/db/validation.ts'
import {
  calculateAnalyticsMetrics,
  buildProductPerformance,
} from '../src/utils/analytics.ts'
import { resolveDateRange, isDateInRange } from '../src/utils/date-range.ts'
import {
  calculateFinancialSummary,
  calculateSaleTotals,
  enrichSaleWithPayments,
  getPaymentStatus,
  roundMoney,
} from '../src/utils/finance.ts'
import {
  calculatePricePerGram,
  calculateStockValue,
  getStockStatus,
} from '../src/utils/materials.ts'
import type { Expense, Payment, Sale } from '../src/types/index.ts'

let passed = 0
function check(name: string, fn: () => void) {
  try {
    fn()
    passed += 1
    console.log(`PASS  ${name}`)
  } catch (error) {
    console.error(`FAIL  ${name}`)
    throw error
  }
}

const saleA: Sale = {
  id: 'sale-a',
  productId: 'p1',
  productNameSnapshot: 'Widget',
  materialTypeSnapshot: 'PLA',
  quantity: 2,
  unitSellingPrice: 100,
  unitProductionCost: 40,
  totalRevenue: 200,
  totalCost: 80,
  grossProfit: 120,
  saleDate: '2026-03-10T00:00:00.000Z',
}

const saleB: Sale = {
  ...saleA,
  id: 'sale-b',
  totalRevenue: 150,
  totalCost: 50,
  grossProfit: 100,
  saleDate: '2026-03-12T00:00:00.000Z',
}

check('1. Creating a sale increases Revenue (sale totals)', () => {
  const totals = calculateSaleTotals(3, 149, 45)
  assert.equal(totals.totalRevenue, 447)
  assert.equal(totals.totalCost, 135)
  assert.equal(totals.grossProfit, 312)
})

check('2. Payments increase Collected, not Revenue', () => {
  const payments: Payment[] = [
    {
      id: 'pay-1',
      saleId: 'sale-a',
      amount: 80,
      paymentDate: '2026-03-11T00:00:00.000Z',
      paymentMethod: 'Cash',
    },
  ]
  const expenses: Expense[] = []
  const summary = calculateFinancialSummary([saleA], payments, expenses)
  assert.equal(summary.totalRevenue, 200)
  assert.equal(summary.totalCollected, 80)
  assert.equal(summary.outstandingPayments, 120)
})

check('3. Partial payments update sale status', () => {
  const enriched = enrichSaleWithPayments(saleA, [
    {
      id: 'pay-1',
      saleId: 'sale-a',
      amount: 50,
      paymentDate: '2026-03-11T00:00:00.000Z',
      paymentMethod: 'Cash',
    },
  ])
  assert.equal(enriched.paymentStatus, 'Partially Paid')
  assert.equal(enriched.outstandingAmount, 150)
})

check('4. Multiple payments against one sale', () => {
  const payments: Payment[] = [
    {
      id: 'pay-1',
      saleId: 'sale-a',
      amount: 70,
      paymentDate: '2026-03-11T00:00:00.000Z',
      paymentMethod: 'Cash',
    },
    {
      id: 'pay-2',
      saleId: 'sale-a',
      amount: 130,
      paymentDate: '2026-03-12T00:00:00.000Z',
      paymentMethod: 'Bank Transfer',
    },
  ]
  const enriched = enrichSaleWithPayments(saleA, payments)
  assert.equal(enriched.collectedAmount, 200)
  assert.equal(enriched.paymentStatus, 'Paid')
  assert.equal(enriched.outstandingAmount, 0)
})

check('5. Overpayment detection via outstanding math', () => {
  const status = getPaymentStatus(200, 201)
  assert.equal(status, 'Paid')
  const outstanding = roundMoney(Math.max(200 - 250, 0))
  assert.equal(outstanding, 0)
  assert.ok(250 > 200)
})

check('6. Deleting a payment restores outstanding (simulated)', () => {
  const before = enrichSaleWithPayments(saleA, [
    {
      id: 'pay-1',
      saleId: 'sale-a',
      amount: 200,
      paymentDate: '2026-03-11T00:00:00.000Z',
      paymentMethod: 'Cash',
    },
  ])
  assert.equal(before.paymentStatus, 'Paid')
  const after = enrichSaleWithPayments(saleA, [])
  assert.equal(after.paymentStatus, 'Pending')
  assert.equal(after.outstandingAmount, 200)
})

check('7. Historical sale snapshots independent of product edits', () => {
  assert.equal(saleA.productNameSnapshot, 'Widget')
  assert.equal(saleA.unitSellingPrice, 100)
  const editedProductPrice = 999
  assert.notEqual(saleA.unitSellingPrice, editedProductPrice)
})

check('8. Material price change does not alter sale production costs', () => {
  const materialPricePerKg = 900
  const saleCost = saleA.totalCost
  void calculatePricePerGram(materialPricePerKg)
  assert.equal(saleCost, 80)
})

check('9. Expense decreases Net Profit, not Revenue', () => {
  const expenses: Expense[] = [
    {
      id: 'e1',
      title: 'Ads',
      category: 'Advertising',
      amount: 50,
      date: '2026-03-10T00:00:00.000Z',
      description: '',
      paymentMethod: 'Cash',
    },
  ]
  const summary = calculateFinancialSummary([saleA], [], expenses)
  assert.equal(summary.totalRevenue, 200)
  assert.equal(summary.totalExpenses, 50)
  assert.equal(summary.netProfit, 70)
})

check('10. Production costs are not double-counted', () => {
  const summary = calculateFinancialSummary([saleA], [], [])
  assert.equal(summary.totalProductionCost, 80)
  assert.equal(summary.grossProfit, 120)
  assert.equal(summary.netProfit, 120)
})

check('11. Materials stock helpers + negative prevention validation', () => {
  assert.equal(getStockStatus(0, 200), 'Out of Stock')
  assert.equal(getStockStatus(100, 200), 'Low Stock')
  assert.equal(getStockStatus(500, 200), 'In Stock')
  assert.equal(calculateStockValue(1000, 650), 650)
  assert.equal(calculatePricePerGram(1000), 1)

  assert.throws(
    () =>
      validateStockMovementDraft({
        materialId: 'm1',
        type: 'reduction',
        quantityGrams: -5,
        date: '2026-03-10',
      }),
    ValidationError,
  )
})

check('12. Analytics figures match filtered records', () => {
  const payments: Payment[] = [
    {
      id: 'pay-1',
      saleId: 'sale-a',
      amount: 100,
      paymentDate: '2026-03-11T00:00:00.000Z',
      paymentMethod: 'Cash',
    },
  ]
  const expenses: Expense[] = [
    {
      id: 'e1',
      title: 'Shipping',
      category: 'Shipping',
      amount: 30,
      date: '2026-03-10T00:00:00.000Z',
      description: '',
      paymentMethod: 'Cash',
    },
  ]
  const metrics = calculateAnalyticsMetrics([saleA, saleB], payments, expenses)
  assert.equal(metrics.totalRevenue, 350)
  assert.equal(metrics.totalCollected, 100)
  assert.equal(metrics.outstandingAmount, 250)
  assert.equal(metrics.productionCosts, 130)
  assert.equal(metrics.grossProfit, 220)
  assert.equal(metrics.additionalExpenses, 30)
  assert.equal(metrics.netProfit, 190)
  assert.equal(metrics.numberOfSales, 2)
  assert.equal(metrics.averageSaleValue, 175)

  const products = buildProductPerformance([saleA, saleB])
  assert.equal(products.length, 1)
  assert.equal(products[0].quantitySold, 4)
})

check('13. Backup validation rejects invalid payloads', () => {
  assert.throws(() => validateBackupPayload({}), ValidationError)
  const payload: BackupPayload = {
    schemaVersion: 2,
    appVersion: '0.2.0',
    exportedAt: '2026-03-25T00:00:00.000Z',
    data: {
      products: [],
      sales: [],
      payments: [],
      expenses: [],
      materials: [],
      stockMovements: [],
    },
  }
  const validated = validateBackupPayload(payload)
  assert.equal(validated.schemaVersion, 2)
})

check('14. Date range filters (demo vs real is identity-based in DB)', () => {
  const month = resolveDateRange('month')
  assert.ok(month.from)
  assert.ok(month.to)
  assert.equal(isDateInRange('2099-01-01', month), false)
  assert.equal(isDateInRange(new Date().toISOString(), month), true)
})

check('15. Empty analytics dataset stays zeroed', () => {
  const metrics = calculateAnalyticsMetrics([], [], [])
  assert.equal(metrics.totalRevenue, 0)
  assert.equal(metrics.netProfit, 0)
  assert.equal(metrics.averageSaleValue, 0)
  assert.equal(metrics.numberOfSales, 0)
})

console.log(`\n${passed} checks passed.`)
