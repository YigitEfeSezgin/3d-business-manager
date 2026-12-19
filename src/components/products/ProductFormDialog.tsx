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
import { formatCurrency, formatPercent } from '@/lib/format'
import {
  MATERIAL_TYPES,
  type MaterialType,
  type Product,
  type ProductInput,
} from '@/types'
import { calculateProductEconomics } from '@/utils/finance'

interface ProductFormDialogProps {
  open: boolean
  product?: Product | null
  onOpenChange: (open: boolean) => void
  onSubmit: (input: ProductInput) => Promise<void>
}

interface FormState {
  name: string
  description: string
  materialType: MaterialType
  filamentWeightGrams: string
  unitProductionCost: string
  unitSellingPrice: string
  notes: string
}

const emptyForm: FormState = {
  name: '',
  description: '',
  materialType: 'PLA',
  filamentWeightGrams: '',
  unitProductionCost: '',
  unitSellingPrice: '',
  notes: '',
}

function toFormState(product?: Product | null): FormState {
  if (!product) return emptyForm

  return {
    name: product.name,
    description: product.description ?? '',
    materialType: product.materialType,
    filamentWeightGrams:
      product.filamentWeightGrams !== undefined
        ? String(product.filamentWeightGrams)
        : '',
    unitProductionCost: String(product.unitProductionCost),
    unitSellingPrice: String(product.unitSellingPrice),
    notes: product.notes ?? '',
  }
}

function parseOptionalNumber(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  return Number(trimmed)
}

export function ProductFormDialog({
  open,
  product,
  onOpenChange,
  onSubmit,
}: ProductFormDialogProps) {
  const [form, setForm] = useState<FormState>(emptyForm)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useLayoutEffect(() => {
    if (!open) {
      setForm(emptyForm)
      setError(null)
      setSaving(false)
      return
    }

    setForm(toFormState(product))
    setError(null)
    setSaving(false)
  }, [open, product])

  const economics = useMemo(() => {
    const selling = Number(form.unitSellingPrice)
    const cost = Number(form.unitProductionCost)
    if (Number.isNaN(selling) || Number.isNaN(cost)) {
      return calculateProductEconomics(0, 0)
    }
    return calculateProductEconomics(selling, cost)
  }, [form.unitProductionCost, form.unitSellingPrice])

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSaving(true)

    try {
      const filamentWeightGrams = parseOptionalNumber(form.filamentWeightGrams)
      const unitProductionCost = Number(form.unitProductionCost)
      const unitSellingPrice = Number(form.unitSellingPrice)

      if (!form.name.trim()) {
        throw new Error('Product name is required.')
      }
      if (Number.isNaN(unitProductionCost)) {
        throw new Error('Unit production cost must be a valid number.')
      }
      if (Number.isNaN(unitSellingPrice)) {
        throw new Error('Selling price must be a valid number.')
      }
      if (
        form.filamentWeightGrams.trim() &&
        (filamentWeightGrams === undefined || Number.isNaN(filamentWeightGrams))
      ) {
        throw new Error('Filament weight must be a valid number.')
      }

      const input: ProductInput = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        materialType: form.materialType,
        filamentWeightGrams,
        unitProductionCost,
        unitSellingPrice,
        notes: form.notes.trim() || undefined,
      }

      await onSubmit(input)
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.')
    } finally {
      setSaving(false)
    }
  }

  const isEditing = Boolean(product)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <form onSubmit={handleSubmit} className="flex max-h-[92vh] flex-col">
        <DialogHeader
          title={isEditing ? 'Edit Product' : 'Add Product'}
          description="Enter manual production cost and selling price. Costs are never auto-calculated."
          onClose={() => onOpenChange(false)}
        />

        <DialogBody className="space-y-4">
          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="product-name">Product Name *</Label>
            <Input
              id="product-name"
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              placeholder="e.g. Cable Organizer"
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-description">Description</Label>
            <Textarea
              id="product-description"
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              placeholder="Optional product details"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="product-material">Material Type *</Label>
              <Select
                id="product-material"
                value={form.materialType}
                onChange={(event) =>
                  updateField('materialType', event.target.value as MaterialType)
                }
              >
                {MATERIAL_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-weight">Filament Weight (g)</Label>
              <Input
                id="product-weight"
                type="number"
                min="0"
                step="0.1"
                value={form.filamentWeightGrams}
                onChange={(event) =>
                  updateField('filamentWeightGrams', event.target.value)
                }
                placeholder="Optional"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="product-cost">Unit Production Cost (TRY) *</Label>
              <Input
                id="product-cost"
                type="number"
                min="0"
                step="0.01"
                value={form.unitProductionCost}
                onChange={(event) =>
                  updateField('unitProductionCost', event.target.value)
                }
                placeholder="0.00"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-price">Selling Price (TRY) *</Label>
              <Input
                id="product-price"
                type="number"
                min="0"
                step="0.01"
                value={form.unitSellingPrice}
                onChange={(event) =>
                  updateField('unitSellingPrice', event.target.value)
                }
                placeholder="0.00"
                required
              />
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Expected Profit
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {formatCurrency(economics.expectedProfit)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Profit Margin
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {formatPercent(economics.profitMargin)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-notes">Notes</Label>
            <Textarea
              id="product-notes"
              value={form.notes}
              onChange={(event) => updateField('notes', event.target.value)}
              placeholder="Optional internal notes"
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
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Product'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  )
}
