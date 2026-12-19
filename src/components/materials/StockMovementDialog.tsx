import { useLayoutEffect, useState, type FormEvent } from 'react'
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
import { formatWeightGrams } from '@/lib/format'
import type { Material, StockMovementType } from '@/types'

interface StockMovementDialogProps {
  open: boolean
  material: Material | null
  onOpenChange: (open: boolean) => void
  onSubmit: (input: {
    type: StockMovementType
    quantityGrams: number
    absoluteStockGrams?: number
    date: string
    notes?: string
  }) => Promise<void>
}

interface FormState {
  type: StockMovementType
  quantityGrams: string
  absoluteStockGrams: string
  date: string
  notes: string
}

function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10)
}

const emptyForm = (): FormState => ({
  type: 'purchase',
  quantityGrams: '',
  absoluteStockGrams: '',
  date: todayInputValue(),
  notes: '',
})

export function StockMovementDialog({
  open,
  material,
  onOpenChange,
  onSubmit,
}: StockMovementDialogProps) {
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
    setForm({
      ...emptyForm(),
      absoluteStockGrams: material
        ? String(material.remainingWeightGrams)
        : '',
    })
    setError(null)
    setSaving(false)
  }, [open, material])

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!material) return

    setError(null)
    setSaving(true)

    try {
      if (form.type === 'correction') {
        const absoluteStockGrams = Number(form.absoluteStockGrams)
        if (Number.isNaN(absoluteStockGrams) || absoluteStockGrams < 0) {
          throw new Error('Corrected stock must be a non-negative number.')
        }
        await onSubmit({
          type: 'correction',
          quantityGrams: 0,
          absoluteStockGrams,
          date: new Date(form.date).toISOString(),
          notes: form.notes.trim() || undefined,
        })
      } else {
        const quantityGrams = Number(form.quantityGrams)
        if (Number.isNaN(quantityGrams) || quantityGrams <= 0) {
          throw new Error('Quantity must be greater than zero.')
        }
        if (
          form.type === 'reduction' &&
          quantityGrams > material.remainingWeightGrams
        ) {
          throw new Error('Stock cannot become negative.')
        }
        await onSubmit({
          type: form.type,
          quantityGrams,
          date: new Date(form.date).toISOString(),
          notes: form.notes.trim() || undefined,
        })
      }
      onOpenChange(false)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to apply stock movement.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader
        title="Stock Movement"
        description={
          material
            ? `Adjust stock for ${material.name}. Current: ${formatWeightGrams(material.remainingWeightGrams)}`
            : 'Adjust material stock.'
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

          <div className="space-y-2">
            <Label htmlFor="movement-type">Movement type</Label>
            <Select
              id="movement-type"
              value={form.type}
              onChange={(event) =>
                updateField('type', event.target.value as StockMovementType)
              }
            >
              <option value="purchase">Stock purchase / addition</option>
              <option value="reduction">Stock reduction</option>
              <option value="correction">Manual stock correction</option>
            </Select>
          </div>

          {form.type === 'correction' ? (
            <div className="space-y-2">
              <Label htmlFor="movement-absolute">New stock quantity (g)</Label>
              <Input
                id="movement-absolute"
                type="number"
                min="0"
                step="0.01"
                value={form.absoluteStockGrams}
                onChange={(event) =>
                  updateField('absoluteStockGrams', event.target.value)
                }
                required
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="movement-qty">Quantity (g)</Label>
              <Input
                id="movement-qty"
                type="number"
                min="0.01"
                step="0.01"
                value={form.quantityGrams}
                onChange={(event) =>
                  updateField('quantityGrams', event.target.value)
                }
                required
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="movement-date">Movement date</Label>
            <Input
              id="movement-date"
              type="date"
              value={form.date}
              onChange={(event) => updateField('date', event.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="movement-notes">Notes (optional)</Label>
            <Textarea
              id="movement-notes"
              value={form.notes}
              onChange={(event) => updateField('notes', event.target.value)}
              rows={3}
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
          <Button type="submit" disabled={saving || !material}>
            {saving ? 'Saving...' : 'Apply movement'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  )
}
