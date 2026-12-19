import { db } from '@/db/database'
import { toUserFacingError } from '@/db/errors'
import { validateSaleInput } from '@/db/validation'
import { createId } from '@/lib/utils'
import type { Sale, SaleInput } from '@/types'
import { calculateSaleTotals } from '@/utils/finance'

export async function getAllSales(): Promise<Sale[]> {
  try {
    return await db.sales.orderBy('saleDate').reverse().toArray()
  } catch (error) {
    throw toUserFacingError(error, 'Failed to load sales')
  }
}

export async function getSaleById(id: string): Promise<Sale | undefined> {
  try {
    return await db.sales.get(id)
  } catch (error) {
    throw toUserFacingError(error, 'Failed to load sale')
  }
}

export async function createSale(input: SaleInput): Promise<Sale> {
  try {
    const validated = validateSaleInput(input)
    const totals = calculateSaleTotals(
      validated.quantity,
      validated.unitSellingPrice,
      validated.unitProductionCost,
    )

    const sale: Sale = {
      id: createId(),
      ...validated,
      ...totals,
    }

    await db.sales.add(sale)
    return sale
  } catch (error) {
    throw toUserFacingError(error, 'Failed to create sale')
  }
}

export async function updateSale(id: string, input: SaleInput): Promise<Sale> {
  try {
    const existing = await db.sales.get(id)
    if (!existing) {
      throw new Error('Sale not found.')
    }

    const validated = validateSaleInput(input)
    const totals = calculateSaleTotals(
      validated.quantity,
      validated.unitSellingPrice,
      validated.unitProductionCost,
    )

    const sale: Sale = {
      ...existing,
      ...validated,
      ...totals,
    }

    await db.sales.put(sale)
    return sale
  } catch (error) {
    throw toUserFacingError(error, 'Failed to update sale')
  }
}

export async function deleteSale(id: string): Promise<void> {
  try {
    await db.transaction('rw', db.sales, db.payments, async () => {
      await db.payments.where('saleId').equals(id).delete()
      await db.sales.delete(id)
    })
  } catch (error) {
    throw toUserFacingError(error, 'Failed to delete sale')
  }
}
