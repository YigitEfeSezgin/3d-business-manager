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
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  type Expense,
  type ExpenseCategory,
  type ExpenseInput,
  type PaymentMethod,
} from '@/types'

interface ExpenseFormDialogProps {
  open: boolean
  expense?: Expense | null
  onOpenChange: (open: boolean) => void
  onSubmit: (input: ExpenseInput) => Promise<void>
}

interface FormState {
  title: string
  category: ExpenseCategory
  amount: string
  date: string
  paymentMethod: PaymentMethod
  description: string
  notes: string
}

function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10)
}

const emptyForm = (): FormState => ({
  title: '',
  category: 'Other',
  amount: '',
  date: todayInputValue(),
  paymentMethod: 'Cash',
  description: '',
  notes: '',
})

function toFormState(expense?: Expense | null): FormState {
  if (!expense) return emptyForm()
  return {
    title: expense.title,
    category: expense.category,
    amount: String(expense.amount),
    date: expense.date.slice(0, 10),
    paymentMethod: expense.paymentMethod,
    description: expense.description ?? '',
    notes: expense.notes ?? '',
  }
}

export function ExpenseFormDialog({
  open,
  expense,
  onOpenChange,
  onSubmit,
}: ExpenseFormDialogProps) {
  const isEdit = Boolean(expense)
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
    setForm(toFormState(expense))
    setError(null)
    setSaving(false)
  }, [open, expense])

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSaving(true)

    try {
      const amount = Number(form.amount)
      if (Number.isNaN(amount) || amount <= 0) {
        throw new Error('Amount must be greater than zero.')
      }

      await onSubmit({
        title: form.title,
        category: form.category,
        amount,
        date: new Date(form.date).toISOString(),
        paymentMethod: form.paymentMethod,
        description: form.description.trim(),
        notes: form.notes.trim() || undefined,
      })
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader
        title={isEdit ? 'Edit Expense' : 'Add Expense'}
        description="Business expenses are separate from production costs recorded on sales."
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
              <Label htmlFor="expense-title">Title</Label>
              <Input
                id="expense-title"
                value={form.title}
                onChange={(event) => updateField('title', event.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-category">Category</Label>
              <Select
                id="expense-category"
                value={form.category}
                onChange={(event) =>
                  updateField(
                    'category',
                    event.target.value as ExpenseCategory,
                  )
                }
              >
                {EXPENSE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-amount">Amount (₺)</Label>
              <Input
                id="expense-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(event) => updateField('amount', event.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-date">Expense date</Label>
              <Input
                id="expense-date"
                type="date"
                value={form.date}
                onChange={(event) => updateField('date', event.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-method">Payment method</Label>
              <Select
                id="expense-method"
                value={form.paymentMethod}
                onChange={(event) =>
                  updateField(
                    'paymentMethod',
                    event.target.value as PaymentMethod,
                  )
                }
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="expense-description">Description (optional)</Label>
              <Textarea
                id="expense-description"
                value={form.description}
                onChange={(event) =>
                  updateField('description', event.target.value)
                }
                rows={3}
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="expense-notes">Notes (optional)</Label>
              <Textarea
                id="expense-notes"
                value={form.notes}
                onChange={(event) => updateField('notes', event.target.value)}
                rows={2}
              />
            </div>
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
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add expense'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  )
}
