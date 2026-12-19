import {
  useLayoutEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { formatCurrency } from '@/lib/format'
import type { Product, Sale, SaleInput } from '@/types'
import { calculateSaleTotals } from '@/utils/finance'

interface SaleFormDialogProps {
  open: boolean
  sale?: Sale | null
  products: Product[]
  onOpenChange: (open: boolean) => void
  onSubmit: (input: SaleInput) => Promise<void>
}

interface FormState {
  productId: string
  quantity: string
  unitSellingPrice: string
  unitProductionCost: string
  customerName: string
  saleDate: string
  notes: string
}

function todayInputValue(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function toDateInputValue(value: string): string {
  if (!value) return todayInputValue()
  return value.slice(0, 10)
}

function toStoredSaleDate(dateInput: string): string {
  return new Date(`${dateInput}T12:00:00`).toISOString()
}

function emptyForm(): FormState {
  return {
    productId: '',
    quantity: '1',
    unitSellingPrice: '',
    unitProductionCost: '',
    customerName: '',
    saleDate: todayInputValue(),
    notes: '',
  }
}

function toFormState(sale?: Sale | null): FormState {
  if (!sale) return emptyForm()

  return {
    productId: sale.productId,
    quantity: String(sale.quantity),
    unitSellingPrice: String(sale.unitSellingPrice),
    unitProductionCost: String(sale.unitProductionCost),
    customerName: sale.customerName ?? '',
    saleDate: toDateInputValue(sale.saleDate),
    notes: sale.notes ?? '',
  }
}

export function SaleFormDialog({
  open,
  sale,
  products,
  onOpenChange,
  onSubmit,
}: SaleFormDialogProps) {
  const [form, setForm] = useState<FormState>(emptyForm)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useLayoutEffect(() => {
    if (!open) {
      setForm(emptyForm())
      setError(null)
      setSaving(false)
      return
    }

    setForm(toFormState(sale))
    setError(null)
    setSaving(false)
  }, [open, sale])

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === form.productId),
    [products, form.productId],
  )

  const orphanSnapshotLabel =
    sale && form.productId === sale.productId && !selectedProduct
      ? `${sale.productNameSnapshot} (${sale.materialTypeSnapshot}) — archived`
      : null

  const totals = useMemo(() => {
    const quantity = Number(form.quantity)
    const unitSellingPrice = Number(form.unitSellingPrice)
    const unitProductionCost = Number(form.unitProductionCost)

    if (
      Number.isNaN(quantity) ||
      Number.isNaN(unitSellingPrice) ||
      Number.isNaN(unitProductionCost)
    ) {
      return calculateSaleTotals(0, 0, 0)
    }

    return calculateSaleTotals(quantity, unitSellingPrice, unitProductionCost)
  }, [form.quantity, form.unitProductionCost, form.unitSellingPrice])

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handleProductChange(productId: string) {
    const product = products.find((item) => item.id === productId)
    if (!product) {
      updateField('productId', productId)
      return
    }

    setForm((prev) => ({
      ...prev,
      productId: product.id,
      unitSellingPrice: String(product.unitSellingPrice),
      unitProductionCost: String(product.unitProductionCost),
    }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSaving(true)

    try {
      if (!form.productId) {
        throw new Error('Please select a product.')
      }

      const quantity = Number(form.quantity)
      const unitSellingPrice = Number(form.unitSellingPrice)
      const unitProductionCost = Number(form.unitProductionCost)

      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new Error('Quantity must be a positive whole number.')
      }
      if (Number.isNaN(unitSellingPrice)) {
        throw new Error('Unit selling price must be a valid number.')
      }
      if (Number.isNaN(unitProductionCost)) {
        throw new Error('Unit production cost must be a valid number.')
      }
      if (!form.saleDate) {
        throw new Error('Sale date is required.')
      }

      const product = products.find((item) => item.id === form.productId)

      let productNameSnapshot: string
      let materialTypeSnapshot: SaleInput['materialTypeSnapshot']

      if (product) {
        productNameSnapshot = product.name
        materialTypeSnapshot = product.materialType
      } else if (sale && sale.productId === form.productId) {
        productNameSnapshot = sale.productNameSnapshot
        materialTypeSnapshot = sale.materialTypeSnapshot
      } else {
        throw new Error('Selected product could not be found.')
      }

      const input: SaleInput = {
        productId: form.productId,
        productNameSnapshot,
        materialTypeSnapshot,
        quantity,
        unitSellingPrice,
        unitProductionCost,
        customerName: form.customerName.trim() || undefined,
        saleDate: toStoredSaleDate(form.saleDate),
        notes: form.notes.trim() || undefined,
      }

      await onSubmit(input)
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save sale.')
    } finally {
      setSaving(false)
    }
  }

  const isEditing = Boolean(sale)
  const hasProducts = products.length > 0 || Boolean(orphanSnapshotLabel)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <form onSubmit={handleSubmit} className="flex max-h-[92vh] flex-col">
        <DialogHeader
          title={isEditing ? 'Edit Sale' : 'New Sale'}
          description="Product name, material, and prices are saved as snapshots for this sale."
          onClose={() => onOpenChange(false)}
        />

        <DialogBody className="space-y-4">
          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          {!hasProducts ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Add at least one product before recording a sale.
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="sale-product">Product *</Label>
            <Select
              id="sale-product"
              value={form.productId}
              onChange={(event) => handleProductChange(event.target.value)}
              required
              disabled={!hasProducts}
            >
              <option value="" disabled>
                Select a product
              </option>
              {orphanSnapshotLabel ? (
                <option value={sale!.productId}>{orphanSnapshotLabel}</option>
              ) : null}
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} · {product.materialType} ·{' '}
                  {formatCurrency(product.unitSellingPrice)}
                </option>
              ))}
            </Select>
            {selectedProduct ? (
              <p className="text-xs text-slate-500">
                Current catalog price is used as a starting point. You can adjust
                it for this sale only.
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="sale-quantity">Quantity *</Label>
              <Input
                id="sale-quantity"
                type="number"
                min="1"
                step="1"
                value={form.quantity}
                onChange={(event) => updateField('quantity', event.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sale-unit-price">Unit Selling Price (TRY) *</Label>
              <Input
                id="sale-unit-price"
                type="number"
                min="0"
                step="0.01"
                value={form.unitSellingPrice}
                onChange={(event) =>
                  updateField('unitSellingPrice', event.target.value)
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sale-unit-cost">Unit Production Cost (TRY) *</Label>
              <Input
                id="sale-unit-cost"
                type="number"
                min="0"
                step="0.01"
                value={form.unitProductionCost}
                onChange={(event) =>
                  updateField('unitProductionCost', event.target.value)
                }
                required
              />
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Revenue
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {formatCurrency(totals.totalRevenue)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Cost
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {formatCurrency(totals.totalCost)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Gross Profit
              </p>
              <p
                className={`mt-1 text-base font-semibold ${
                  totals.grossProfit < 0 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {formatCurrency(totals.grossProfit)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="sale-customer">Customer Name</Label>
              <Input
                id="sale-customer"
                value={form.customerName}
                onChange={(event) =>
                  updateField('customerName', event.target.value)
                }
                placeholder="Optional"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sale-date">Sale Date *</Label>
              <Input
                id="sale-date"
                type="date"
                value={form.saleDate}
                onChange={(event) => updateField('saleDate', event.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sale-notes">Notes</Label>
            <Textarea
              id="sale-notes"
              value={form.notes}
              onChange={(event) => updateField('notes', event.target.value)}
              placeholder="Optional sale notes"
            />
          </div>
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !hasProducts}>
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Sale'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  )
}
