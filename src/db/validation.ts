import {
  EXPENSE_CATEGORIES,
  MATERIAL_TYPES,
  PAYMENT_METHODS,
  STOCK_MOVEMENT_TYPES,
  type ExpenseInput,
  type MaterialInput,
  type PaymentInput,
  type ProductInput,
  type SaleInput,
  type StockMovementInput,
  type StockMovementType,
} from '@/types'

export class ValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${field} is required.`)
  }
  return value.trim()
}

function requireNumber(value: unknown, field: string, min = 0): number {
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
    throw new ValidationError(`${field} must be a valid number.`)
  }
  if (value < min) {
    throw new ValidationError(`${field} must be at least ${min}.`)
  }
  return value
}

function optionalString(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value !== 'string') {
    throw new ValidationError('Optional text fields must be strings.')
  }
  return value.trim()
}

export function validateProductInput(input: ProductInput): ProductInput {
  const name = requireString(input.name, 'Product name')

  if (!MATERIAL_TYPES.includes(input.materialType)) {
    throw new ValidationError('Invalid material type.')
  }

  const unitProductionCost = requireNumber(
    input.unitProductionCost,
    'Unit production cost',
  )
  const unitSellingPrice = requireNumber(
    input.unitSellingPrice,
    'Unit selling price',
  )

  let filamentWeightGrams: number | undefined
  if (
    input.filamentWeightGrams !== undefined &&
    input.filamentWeightGrams !== null
  ) {
    filamentWeightGrams = requireNumber(
      input.filamentWeightGrams,
      'Filament weight',
    )
  }

  return {
    name,
    description: optionalString(input.description),
    materialType: input.materialType,
    filamentWeightGrams,
    unitProductionCost,
    unitSellingPrice,
    notes: optionalString(input.notes),
  }
}

export function validateSaleInput(input: SaleInput): SaleInput {
  const productId = requireString(input.productId, 'Product')
  const productNameSnapshot = requireString(
    input.productNameSnapshot,
    'Product name snapshot',
  )

  if (!MATERIAL_TYPES.includes(input.materialTypeSnapshot)) {
    throw new ValidationError('Invalid material type snapshot.')
  }

  const quantity = requireNumber(input.quantity, 'Quantity', 1)
  if (!Number.isInteger(quantity)) {
    throw new ValidationError('Quantity must be a whole number.')
  }

  const unitSellingPrice = requireNumber(
    input.unitSellingPrice,
    'Unit selling price',
  )
  const unitProductionCost = requireNumber(
    input.unitProductionCost,
    'Unit production cost',
  )
  const saleDate = requireString(input.saleDate, 'Sale date')

  return {
    productId,
    productNameSnapshot,
    materialTypeSnapshot: input.materialTypeSnapshot,
    quantity,
    unitSellingPrice,
    unitProductionCost,
    customerName: optionalString(input.customerName),
    saleDate,
    notes: optionalString(input.notes),
  }
}

export function validatePaymentInput(input: PaymentInput): PaymentInput {
  const saleId = requireString(input.saleId, 'Sale')
  const amount = requireNumber(input.amount, 'Payment amount', 0.01)
  const paymentDate = requireString(input.paymentDate, 'Payment date')

  if (!PAYMENT_METHODS.includes(input.paymentMethod)) {
    throw new ValidationError('Invalid payment method.')
  }

  return {
    saleId,
    amount,
    paymentDate,
    paymentMethod: input.paymentMethod,
    notes: optionalString(input.notes),
  }
}

export function validateExpenseInput(input: ExpenseInput): ExpenseInput {
  const title = requireString(input.title, 'Expense title')
  const description = optionalString(input.description) ?? ''
  const amount = requireNumber(input.amount, 'Expense amount', 0.01)
  const date = requireString(input.date, 'Expense date')

  if (!EXPENSE_CATEGORIES.includes(input.category)) {
    throw new ValidationError('Invalid expense category.')
  }

  if (!PAYMENT_METHODS.includes(input.paymentMethod)) {
    throw new ValidationError('Invalid payment method.')
  }

  return {
    title,
    category: input.category,
    amount,
    date,
    description,
    paymentMethod: input.paymentMethod,
    notes: optionalString(input.notes),
  }
}

export function validateMaterialInput(input: MaterialInput): MaterialInput {
  const name = requireString(input.name, 'Material name')
  const brand = requireString(input.brand, 'Brand')
  const color = requireString(input.color, 'Color')
  const remainingWeightGrams = requireNumber(
    input.remainingWeightGrams,
    'Current stock',
  )
  const purchasePrice = requireNumber(
    input.purchasePrice,
    'Purchase price per kg',
  )
  const purchaseDate = requireString(input.purchaseDate, 'Purchase date')
  const minStockGrams = requireNumber(
    input.minStockGrams,
    'Minimum stock threshold',
  )

  if (!MATERIAL_TYPES.includes(input.materialType)) {
    throw new ValidationError('Invalid material type.')
  }

  return {
    name,
    materialType: input.materialType,
    brand,
    color,
    remainingWeightGrams,
    purchasePrice,
    purchaseDate,
    minStockGrams,
    notes: optionalString(input.notes),
  }
}

export function validateStockMovementDraft(input: {
  materialId: string
  type: StockMovementType
  quantityGrams: number
  date: string
  notes?: string
  absoluteStockGrams?: number
}): {
  materialId: string
  type: StockMovementType
  quantityGrams: number
  date: string
  notes?: string
  absoluteStockGrams?: number
} {
  const materialId = requireString(input.materialId, 'Material')
  if (!STOCK_MOVEMENT_TYPES.includes(input.type)) {
    throw new ValidationError('Invalid stock movement type.')
  }

  const date = requireString(input.date, 'Movement date')

  let absoluteStockGrams: number | undefined
  let quantityGrams: number

  if (input.type === 'correction') {
    if (
      input.absoluteStockGrams === undefined ||
      input.absoluteStockGrams === null
    ) {
      throw new ValidationError('Corrected stock quantity is required.')
    }
    absoluteStockGrams = requireNumber(
      input.absoluteStockGrams,
      'Corrected stock quantity',
    )
    quantityGrams =
      typeof input.quantityGrams === 'number' &&
      Number.isFinite(input.quantityGrams)
        ? Math.max(0, input.quantityGrams)
        : 0
  } else {
    quantityGrams = requireNumber(input.quantityGrams, 'Quantity', 0.01)
  }

  return {
    materialId,
    type: input.type,
    quantityGrams,
    date,
    notes: optionalString(input.notes),
    absoluteStockGrams,
  }
}

export type { StockMovementInput }
