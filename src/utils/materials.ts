import type { Material, MaterialMetrics, StockStatus } from '@/types'
import { roundMoney } from '@/utils/finance'

export function calculatePricePerGram(purchasePricePerKg: number): number {
  if (purchasePricePerKg <= 0) return 0
  return roundMoney(purchasePricePerKg / 1000)
}

export function calculateStockValue(
  remainingWeightGrams: number,
  purchasePricePerKg: number,
): number {
  return roundMoney((remainingWeightGrams / 1000) * purchasePricePerKg)
}

export function getStockStatus(
  remainingWeightGrams: number,
  minStockGrams: number,
): StockStatus {
  if (remainingWeightGrams <= 0) return 'Out of Stock'
  if (remainingWeightGrams <= minStockGrams) return 'Low Stock'
  return 'In Stock'
}

export function getMaterialMetrics(material: Material): MaterialMetrics {
  return {
    pricePerGram: calculatePricePerGram(material.purchasePrice),
    stockValue: calculateStockValue(
      material.remainingWeightGrams,
      material.purchasePrice,
    ),
    stockStatus: getStockStatus(
      material.remainingWeightGrams,
      material.minStockGrams,
    ),
  }
}
