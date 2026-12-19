import { db } from '@/db/database'
import { ValidationError } from '@/db/validation'
import { APP_VERSION, DB_SCHEMA_VERSION } from '@/types'
import type {
  Expense,
  Material,
  Payment,
  Product,
  Sale,
  StockMovement,
} from '@/types'

export interface BackupPayload {
  schemaVersion: number
  appVersion: string
  exportedAt: string
  data: {
    products: Product[]
    sales: Sale[]
    payments: Payment[]
    expenses: Expense[]
    materials: Material[]
    stockMovements: StockMovement[]
  }
}

export type ImportMode = 'replace' | 'merge'

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requireArray(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new ValidationError(`Backup field "${field}" must be an array.`)
  }
  return value
}

export function validateBackupPayload(raw: unknown): BackupPayload {
  if (!isObject(raw)) {
    throw new ValidationError('Backup file must be a JSON object.')
  }

  if (typeof raw.schemaVersion !== 'number') {
    throw new ValidationError('Backup is missing schemaVersion.')
  }
  if (raw.schemaVersion > DB_SCHEMA_VERSION) {
    throw new ValidationError(
      `Backup schema version ${raw.schemaVersion} is newer than this app (${DB_SCHEMA_VERSION}).`,
    )
  }
  if (!isObject(raw.data)) {
    throw new ValidationError('Backup is missing data.')
  }

  const data = raw.data
  return {
    schemaVersion: raw.schemaVersion,
    appVersion: typeof raw.appVersion === 'string' ? raw.appVersion : 'unknown',
    exportedAt:
      typeof raw.exportedAt === 'string'
        ? raw.exportedAt
        : new Date().toISOString(),
    data: {
      products: requireArray(data.products, 'products') as Product[],
      sales: requireArray(data.sales, 'sales') as Sale[],
      payments: requireArray(data.payments, 'payments') as Payment[],
      expenses: requireArray(data.expenses, 'expenses') as Expense[],
      materials: requireArray(data.materials, 'materials') as Material[],
      stockMovements: requireArray(
        data.stockMovements ?? [],
        'stockMovements',
      ) as StockMovement[],
    },
  }
}

export async function exportBackup(): Promise<BackupPayload> {
  const [products, sales, payments, expenses, materials, stockMovements] =
    await Promise.all([
      db.products.toArray(),
      db.sales.toArray(),
      db.payments.toArray(),
      db.expenses.toArray(),
      db.materials.toArray(),
      db.stockMovements.toArray(),
    ])

  return {
    schemaVersion: DB_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      products,
      sales,
      payments,
      expenses,
      materials,
      stockMovements,
    },
  }
}

export function downloadBackup(payload: BackupPayload): void {
  const day = payload.exportedAt.slice(0, 10)
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `3d-business-manager-backup-${day}.json`
  anchor.click()
  URL.revokeObjectURL(url)
}

export async function importBackup(
  payload: BackupPayload,
  mode: ImportMode,
): Promise<void> {
  const validated = validateBackupPayload(payload)

  await db.transaction('rw', db.tables, async () => {
    if (mode === 'replace') {
      await Promise.all([
        db.products.clear(),
        db.sales.clear(),
        db.payments.clear(),
        db.expenses.clear(),
        db.materials.clear(),
        db.stockMovements.clear(),
      ])
    }

    const putMergeOrReplace = async <T extends { id: string }>(
      getById: (id: string) => Promise<T | undefined>,
      putRow: (row: T) => Promise<unknown>,
      rows: T[],
    ) => {
      for (const row of rows) {
        if (!row?.id) {
          throw new ValidationError('Every record must include an id.')
        }
        if (mode === 'merge') {
          const existing = await getById(row.id)
          if (existing) continue
        }
        await putRow(row)
      }
    }

    await putMergeOrReplace(
      (id) => db.products.get(id),
      (row) => db.products.put(row),
      validated.data.products,
    )
    await putMergeOrReplace(
      (id) => db.sales.get(id),
      (row) => db.sales.put(row),
      validated.data.sales,
    )
    await putMergeOrReplace(
      (id) => db.payments.get(id),
      (row) => db.payments.put(row),
      validated.data.payments,
    )
    await putMergeOrReplace(
      (id) => db.expenses.get(id),
      (row) => db.expenses.put(row),
      validated.data.expenses,
    )
    await putMergeOrReplace(
      (id) => db.materials.get(id),
      (row) => db.materials.put(row),
      validated.data.materials,
    )
    await putMergeOrReplace(
      (id) => db.stockMovements.get(id),
      (row) => db.stockMovements.put(row),
      validated.data.stockMovements,
    )
  })
}

export function summarizeBackup(payload: BackupPayload) {
  return {
    products: payload.data.products.length,
    sales: payload.data.sales.length,
    payments: payload.data.payments.length,
    expenses: payload.data.expenses.length,
    materials: payload.data.materials.length,
    stockMovements: payload.data.stockMovements.length,
    exportedAt: payload.exportedAt,
    schemaVersion: payload.schemaVersion,
    appVersion: payload.appVersion,
  }
}
