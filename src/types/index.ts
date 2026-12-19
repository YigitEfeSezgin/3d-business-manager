export const MATERIAL_TYPES = [
  'PLA',
  'PLA+',
  'PETG',
  'ABS',
  'TPU',
  'Other',
] as const

export type MaterialType = (typeof MATERIAL_TYPES)[number]

export const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Other'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const EXPENSE_CATEGORIES = [
  'Electricity',
  'Shipping',
  'Packaging',
  'Maintenance',
  'Advertising',
  'Equipment',
  'Software',
  'Rent',
  'Other',
] as const

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]

/** Legacy category kept only for reading older local records. */
export const LEGACY_EXPENSE_CATEGORIES = ['Marketing'] as const

export const PAYMENT_STATUSES = ['Paid', 'Partially Paid', 'Pending'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const STOCK_MOVEMENT_TYPES = [
  'purchase',
  'reduction',
  'correction',
] as const
export type StockMovementType = (typeof STOCK_MOVEMENT_TYPES)[number]

export const STOCK_STATUSES = ['In Stock', 'Low Stock', 'Out of Stock'] as const
export type StockStatus = (typeof STOCK_STATUSES)[number]

export interface Product {
  id: string
  name: string
  description?: string
  materialType: MaterialType
  filamentWeightGrams?: number
  unitProductionCost: number
  unitSellingPrice: number
  notes?: string
  isDemo?: boolean
  createdAt: string
  updatedAt: string
}

export interface ProductEconomics {
  expectedProfit: number
  profitMargin: number | null
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'isDemo'>

export interface Sale {
  id: string
  productId: string
  productNameSnapshot: string
  materialTypeSnapshot: MaterialType
  quantity: number
  unitSellingPrice: number
  unitProductionCost: number
  totalRevenue: number
  totalCost: number
  grossProfit: number
  customerName?: string
  saleDate: string
  notes?: string
  isDemo?: boolean
}

export type SaleInput = Omit<
  Sale,
  'id' | 'totalRevenue' | 'totalCost' | 'grossProfit' | 'isDemo'
>

export interface Payment {
  id: string
  saleId: string
  amount: number
  paymentDate: string
  paymentMethod: PaymentMethod
  notes?: string
  isDemo?: boolean
}

export type PaymentInput = Omit<Payment, 'id' | 'isDemo'>

export interface PaymentWithSaleContext extends Payment {
  productNameSnapshot: string
  customerName?: string
  saleTotal: number
  saleCollectedAmount: number
  remainingBalance: number
  paymentStatus: PaymentStatus
}

export interface Expense {
  id: string
  title: string
  category: ExpenseCategory
  amount: number
  date: string
  description: string
  paymentMethod: PaymentMethod
  notes?: string
  isDemo?: boolean
}

export type ExpenseInput = Omit<Expense, 'id' | 'isDemo'>

export interface Material {
  id: string
  name: string
  materialType: MaterialType
  brand: string
  color: string
  remainingWeightGrams: number
  /** Purchase price per kilogram in TRY. */
  purchasePrice: number
  purchaseDate: string
  minStockGrams: number
  notes?: string
  isDemo?: boolean
}

export type MaterialInput = Omit<Material, 'id' | 'isDemo'>

export interface StockMovement {
  id: string
  materialId: string
  type: StockMovementType
  quantityGrams: number
  previousStockGrams: number
  newStockGrams: number
  date: string
  notes?: string
  isDemo?: boolean
}

export type StockMovementInput = Omit<StockMovement, 'id' | 'isDemo'>

export interface FinancialSummary {
  totalRevenue: number
  totalProductionCost: number
  grossProfit: number
  totalExpenses: number
  netProfit: number
  totalCollected: number
  outstandingPayments: number
}

export interface SaleWithPaymentStatus extends Sale {
  collectedAmount: number
  outstandingAmount: number
  paymentStatus: PaymentStatus
}

export interface MonthlyFinancialPoint {
  month: string
  label: string
  revenue: number
  productionCost: number
  grossProfit: number
  expenses: number
  netProfit: number
}

export interface MaterialMetrics {
  pricePerGram: number
  stockValue: number
  stockStatus: StockStatus
}

export const APP_VERSION = '0.2.0'
export const DB_SCHEMA_VERSION = 2
