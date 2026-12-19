import { db } from '@/db/database'
import { createId, nowIso } from '@/lib/utils'
import type {
  Expense,
  Material,
  Payment,
  Product,
  Sale,
  StockMovement,
} from '@/types'
import { calculateSaleTotals } from '@/utils/finance'

/**
 * Loads sample records marked with `isDemo: true`.
 * Does not delete or modify existing user records.
 * Older unmarked demo records (from before isDemo) cannot be safely identified
 * and are left untouched by Clear Demo Data.
 */
export async function seedDemoData(): Promise<{ created: number }> {
  const timestamp = nowIso()

  const products: Product[] = [
    {
      id: createId(),
      name: 'Cable Organizer',
      description: 'Desk cable clip set for tidy workspaces.',
      materialType: 'PLA+',
      filamentWeightGrams: 28,
      unitProductionCost: 45,
      unitSellingPrice: 149,
      isDemo: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      id: createId(),
      name: 'Phone Stand Pro',
      description: 'Adjustable phone stand with rubber feet.',
      materialType: 'PETG',
      filamentWeightGrams: 52,
      unitProductionCost: 75,
      unitSellingPrice: 249,
      isDemo: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      id: createId(),
      name: 'Planter Mini',
      description: 'Geometric mini planter for desks.',
      materialType: 'PLA',
      filamentWeightGrams: 40,
      unitProductionCost: 55,
      unitSellingPrice: 189,
      isDemo: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  ]

  const now = new Date()
  const isoDaysAgo = (days: number) => {
    const date = new Date(now)
    date.setDate(date.getDate() - days)
    return date.toISOString()
  }

  const saleDefs = [
    {
      product: products[0],
      quantity: 3,
      customerName: 'Ayşe K.',
      saleDate: isoDaysAgo(2),
      collectedRatio: 1,
    },
    {
      product: products[1],
      quantity: 2,
      customerName: 'Mehmet Y.',
      saleDate: isoDaysAgo(8),
      collectedRatio: 0.5,
    },
    {
      product: products[2],
      quantity: 4,
      customerName: 'Studio Nord',
      saleDate: isoDaysAgo(18),
      collectedRatio: 0,
    },
    {
      product: products[0],
      quantity: 1,
      customerName: 'Can D.',
      saleDate: isoDaysAgo(35),
      collectedRatio: 1,
    },
    {
      product: products[1],
      quantity: 1,
      customerName: undefined,
      saleDate: isoDaysAgo(42),
      collectedRatio: 1,
    },
  ] as const

  const sales: Sale[] = saleDefs.map((def) => {
    const totals = calculateSaleTotals(
      def.quantity,
      def.product.unitSellingPrice,
      def.product.unitProductionCost,
    )

    return {
      id: createId(),
      productId: def.product.id,
      productNameSnapshot: def.product.name,
      materialTypeSnapshot: def.product.materialType,
      quantity: def.quantity,
      unitSellingPrice: def.product.unitSellingPrice,
      unitProductionCost: def.product.unitProductionCost,
      totalRevenue: totals.totalRevenue,
      totalCost: totals.totalCost,
      grossProfit: totals.grossProfit,
      customerName: def.customerName,
      saleDate: def.saleDate,
      notes: undefined,
      isDemo: true,
    }
  })

  const payments: Payment[] = []
  saleDefs.forEach((def, index) => {
    const sale = sales[index]
    if (def.collectedRatio <= 0) return

    payments.push({
      id: createId(),
      saleId: sale.id,
      amount:
        Math.round(
          calculateSaleTotals(
            def.quantity,
            def.product.unitSellingPrice,
            def.product.unitProductionCost,
          ).totalRevenue *
            def.collectedRatio *
            100,
        ) / 100,
      paymentDate: def.saleDate,
      paymentMethod: index % 2 === 0 ? 'Cash' : 'Bank Transfer',
      notes: def.collectedRatio < 1 ? 'Partial payment received' : undefined,
      isDemo: true,
    })
  })

  const expenses: Expense[] = [
    {
      id: createId(),
      title: 'Cargo pouches',
      category: 'Shipping',
      amount: 320,
      date: isoDaysAgo(5),
      description: 'Packaging materials for outbound orders.',
      paymentMethod: 'Cash',
      isDemo: true,
    },
    {
      id: createId(),
      title: 'Nozzle replacement set',
      category: 'Maintenance',
      amount: 480,
      date: isoDaysAgo(20),
      description: 'Hotend maintenance parts.',
      paymentMethod: 'Bank Transfer',
      isDemo: true,
    },
    {
      id: createId(),
      title: 'Instagram ads',
      category: 'Advertising',
      amount: 750,
      date: isoDaysAgo(27),
      description: 'Promoted product carousel.',
      paymentMethod: 'Other',
      isDemo: true,
    },
  ]

  const materials: Material[] = [
    {
      id: createId(),
      name: 'PLA+ Spool',
      materialType: 'PLA+',
      brand: 'eSun',
      color: 'Matte Black',
      remainingWeightGrams: 780,
      purchasePrice: 650,
      purchaseDate: isoDaysAgo(12),
      minStockGrams: 200,
      notes: 'Main filament for organizers.',
      isDemo: true,
    },
    {
      id: createId(),
      name: 'PETG Spool',
      materialType: 'PETG',
      brand: 'Polymaker',
      color: 'Clear',
      remainingWeightGrams: 910,
      purchasePrice: 820,
      purchaseDate: isoDaysAgo(30),
      minStockGrams: 250,
      isDemo: true,
    },
    {
      id: createId(),
      name: 'TPU Flex',
      materialType: 'TPU',
      brand: 'Filamentum',
      color: 'Orange',
      remainingWeightGrams: 120,
      purchasePrice: 980,
      purchaseDate: isoDaysAgo(45),
      minStockGrams: 200,
      notes: 'Low stock demo spool.',
      isDemo: true,
    },
  ]

  const stockMovements: StockMovement[] = materials.map((material) => ({
    id: createId(),
    materialId: material.id,
    type: 'purchase',
    quantityGrams: material.remainingWeightGrams,
    previousStockGrams: 0,
    newStockGrams: material.remainingWeightGrams,
    date: material.purchaseDate,
    notes: 'Initial demo stock',
    isDemo: true,
  }))

  await db.transaction('rw', db.tables, async () => {
    await db.products.bulkAdd(products)
    await db.sales.bulkAdd(sales)
    await db.payments.bulkAdd(payments)
    await db.expenses.bulkAdd(expenses)
    await db.materials.bulkAdd(materials)
    await db.stockMovements.bulkAdd(stockMovements)
  })

  return {
    created:
      products.length +
      sales.length +
      payments.length +
      expenses.length +
      materials.length +
      stockMovements.length,
  }
}

export async function countDemoRecords(): Promise<number> {
  const [products, sales, payments, expenses, materials, movements] =
    await Promise.all([
      db.products.filter((row) => row.isDemo === true).count(),
      db.sales.filter((row) => row.isDemo === true).count(),
      db.payments.filter((row) => row.isDemo === true).count(),
      db.expenses.filter((row) => row.isDemo === true).count(),
      db.materials.filter((row) => row.isDemo === true).count(),
      db.stockMovements.filter((row) => row.isDemo === true).count(),
    ])

  return products + sales + payments + expenses + materials + movements
}
