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
import {
  MATERIAL_TYPES,
  type Material,
  type MaterialInput,
  type MaterialType,
} from '@/types'
import {
  calculatePricePerGram,
  calculateStockValue,
} from '@/utils/materials'

interface MaterialFormDialogProps {
  open: boolean
  material?: Material | null
  onOpenChange: (open: boolean) => void
  onSubmit: (input: MaterialInput) => Promise<void>
}

interface FormState {
  name: string
  materialType: MaterialType
  brand: string
  color: string
  remainingWeightGrams: string
  purchasePrice: string
  purchaseDate: string
  minStockGrams: string
  notes: string
}

function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10)
}

const emptyForm = (): FormState => ({
  name: '',
  materialType: 'PLA',
  brand: '',
  color: '',
  remainingWeightGrams: '',
  purchasePrice: '',
  purchaseDate: todayInputValue(),
  minStockGrams: '200',
  notes: '',
})

function toFormState(material?: Material | null): FormState {
  if (!material) return emptyForm()
  return {
    name: material.name,
    materialType: material.materialType,
    brand: material.brand,
    color: material.color,
    remainingWeightGrams: String(material.remainingWeightGrams),
    purchasePrice: String(material.purchasePrice),
    purchaseDate: material.purchaseDate.slice(0, 10),
    minStockGrams: String(material.minStockGrams),
    notes: material.notes ?? '',
  }
}

export function MaterialFormDialog({
  open,
  material,
  onOpenChange,
  onSubmit,
}: MaterialFormDialogProps) {
  const isEdit = Boolean(material)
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
    setForm(toFormState(material))
    setError(null)
    setSaving(false)
  }, [open, material])

  const preview = useMemo(() => {
    const weight = Number(form.remainingWeightGrams)
    const price = Number(form.purchasePrice)
    if (Number.isNaN(weight) || Number.isNaN(price)) {
      return { pricePerGram: 0, stockValue: 0 }
    }
    return {
      pricePerGram: calculatePricePerGram(price),
      stockValue: calculateStockValue(weight, price),
    }
  }, [form.purchasePrice, form.remainingWeightGrams])

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSaving(true)

    try {
      const remainingWeightGrams = Number(form.remainingWeightGrams)
      const purchasePrice = Number(form.purchasePrice)
      const minStockGrams = Number(form.minStockGrams)

      if (Number.isNaN(remainingWeightGrams) || remainingWeightGrams < 0) {
        throw new Error('Current stock must be a valid non-negative number.')
      }
      if (Number.isNaN(purchasePrice) || purchasePrice < 0) {
        throw new Error('Purchase price per kg must be a valid number.')
      }
      if (Number.isNaN(minStockGrams) || minStockGrams < 0) {
        throw new Error('Minimum stock threshold must be a valid number.')
      }

      await onSubmit({
        name: form.name,
        materialType: form.materialType,
        brand: form.brand,
        color: form.color,
        remainingWeightGrams: isEdit
          ? material!.remainingWeightGrams
          : remainingWeightGrams,
        purchasePrice,
        purchaseDate: new Date(form.purchaseDate).toISOString(),
        minStockGrams,
        notes: form.notes.trim() || undefined,
      })
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save material.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader
        title={isEdit ? 'Edit Material' : 'Add Material'}
        description={
          isEdit
            ? 'Update material details. Stock quantity is changed via stock movements.'
            : 'Add a filament spool or material with current stock and purchase price.'
        }
        onClose={() => onOpenChange(false)}
      />
      <form onSubmit={handleSubmit}>
        <DialogBody className="space-y-4">
          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="material-name">Material name</Label>
              <Input
                id="material-name"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="material-type">Material type</Label>
              <Select
                id="material-type"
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
              <Label htmlFor="material-brand">Brand</Label>
              <Input
                id="material-brand"
                value={form.brand}
                onChange={(event) => updateField('brand', event.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="material-color">Color</Label>
              <Input
                id="material-color"
                value={form.color}
                onChange={(event) => updateField('color', event.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="material-stock">
                {isEdit ? 'Current stock (g) — read only' : 'Current stock (g)'}
              </Label>
              <Input
                id="material-stock"
                type="number"
                min="0"
                step="0.01"
                value={form.remainingWeightGrams}
                onChange={(event) =>
                  updateField('remainingWeightGrams', event.target.value)
                }
                disabled={isEdit}
                required={!isEdit}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="material-min">Minimum stock warning (g)</Label>
              <Input
                id="material-min"
                type="number"
                min="0"
                step="1"
                value={form.minStockGrams}
                onChange={(event) =>
                  updateField('minStockGrams', event.target.value)
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="material-price">Purchase price / kg (₺)</Label>
              <Input
                id="material-price"
                type="number"
                min="0"
                step="0.01"
                value={form.purchasePrice}
                onChange={(event) =>
                  updateField('purchasePrice', event.target.value)
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="material-date">Purchase date</Label>
              <Input
                id="material-date"
                type="date"
                value={form.purchaseDate}
                onChange={(event) =>
                  updateField('purchaseDate', event.target.value)
                }
                required
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="material-notes">Notes (optional)</Label>
              <Textarea
                id="material-notes"
                value={form.notes}
                onChange={(event) => updateField('notes', event.target.value)}
                rows={3}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <p>
              Price per gram:{' '}
              <span className="font-semibold text-slate-900">
                {formatCurrency(preview.pricePerGram)}
              </span>
            </p>
            <p className="mt-1">
              Stock value:{' '}
              <span className="font-semibold text-slate-900">
                {formatCurrency(preview.stockValue)}
              </span>
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Changing purchase price does not alter historical sales or
              production costs.
            </p>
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
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add material'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  )
}
