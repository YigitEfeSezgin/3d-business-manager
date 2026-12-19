import Dexie, { type EntityTable } from 'dexie'
import type {
  Expense,
  Material,
  Payment,
  Product,
  Sale,
  StockMovement,
} from '@/types'

export class BusinessDatabase extends Dexie {
  products!: EntityTable<Product, 'id'>
  sales!: EntityTable<Sale, 'id'>
  payments!: EntityTable<Payment, 'id'>
  expenses!: EntityTable<Expense, 'id'>
  materials!: EntityTable<Material, 'id'>
  stockMovements!: EntityTable<StockMovement, 'id'>

  constructor() {
    super('ThreeDBusinessManager')

    this.version(1).stores({
      products: 'id, name, materialType, createdAt, updatedAt',
      sales: 'id, productId, saleDate, customerName',
      payments: 'id, saleId, paymentDate, paymentMethod',
      expenses: 'id, category, date',
      materials: 'id, materialType, brand, purchaseDate',
    })

    this.version(2)
      .stores({
        products: 'id, name, materialType, createdAt, updatedAt, isDemo',
        sales: 'id, productId, saleDate, customerName, isDemo',
        payments: 'id, saleId, paymentDate, paymentMethod, isDemo',
        expenses: 'id, category, date, paymentMethod, isDemo',
        materials: 'id, materialType, brand, purchaseDate, isDemo',
        stockMovements: 'id, materialId, type, date, isDemo',
      })
      .upgrade(async (tx) => {
        const expenses = await tx.table('expenses').toArray()
        for (const expense of expenses) {
          const next = { ...(expense as Record<string, unknown>) }
          if (next.category === 'Marketing') {
            next.category = 'Advertising'
          }
          if (!next.paymentMethod) {
            next.paymentMethod = 'Other'
          }
          if (next.description == null) {
            next.description = ''
          }
          await tx.table('expenses').put(next)
        }

        const materials = await tx.table('materials').toArray()
        for (const material of materials) {
          const next = { ...(material as Material) }
          if (next.minStockGrams == null) {
            next.minStockGrams = 200
          }
          await tx.table('materials').put(next)
        }
      })
  }
}

export const db = new BusinessDatabase()

export async function clearAllData(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all([
      db.products.clear(),
      db.sales.clear(),
      db.payments.clear(),
      db.expenses.clear(),
      db.materials.clear(),
      db.stockMovements.clear(),
    ])
  })
}

export async function clearDemoData(): Promise<number> {
  let removed = 0

  await db.transaction('rw', db.tables, async () => {
      const demoSaleIds = new Set(
        (await db.sales.filter((sale) => sale.isDemo === true).toArray()).map(
          (sale) => sale.id,
        ),
      )

      removed += await db.payments
        .filter(
          (payment) =>
            payment.isDemo === true || demoSaleIds.has(payment.saleId),
        )
        .delete()
      removed += await db.sales.filter((sale) => sale.isDemo === true).delete()
      removed += await db.products
        .filter((product) => product.isDemo === true)
        .delete()
      removed += await db.expenses
        .filter((expense) => expense.isDemo === true)
        .delete()
      removed += await db.stockMovements
        .filter((movement) => movement.isDemo === true)
        .delete()
      removed += await db.materials
        .filter((material) => material.isDemo === true)
        .delete()
  })

  return removed
}
