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
import { formatCurrency, formatDate } from '@/lib/format'
import {
  PAYMENT_METHODS,
  type Payment,
  type PaymentInput,
  type PaymentMethod,
  type SaleWithPaymentStatus,
} from '@/types'
import { roundMoney } from '@/utils/finance'

interface PaymentFormDialogProps {
  open: boolean
  payment?: Payment | null
  sales: SaleWithPaymentStatus[]
  onOpenChange: (open: boolean) => void
  onSubmit: (input: PaymentInput) => Promise<void>
}

interface FormState {
  saleId: string
  amount: string
  paymentDate: string
  paymentMethod: PaymentMethod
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

function toStoredPaymentDate(dateInput: string): string {
  return new Date(`${dateInput}T12:00:00`).toISOString()
}

function emptyForm(defaultSaleId = ''): FormState {
  return {
    saleId: defaultSaleId,
    amount: '',
    paymentDate: todayInputValue(),
    paymentMethod: 'Cash',
    notes: '',
  }
}

function toFormState(payment?: Payment | null): FormState {
  if (!payment) return emptyForm()

  return {
    saleId: payment.saleId,
    amount: String(payment.amount),
    paymentDate: toDateInputValue(payment.paymentDate),
    paymentMethod: payment.paymentMethod,
    notes: payment.notes ?? '',
  }
}

export function PaymentFormDialog({
  open,
  payment,
  sales,
  onOpenChange,
  onSubmit,
}: PaymentFormDialogProps) {
  const [form, setForm] = useState<FormState>(emptyForm())
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useLayoutEffect(() => {
    if (!open) {
      setForm(emptyForm())
      setError(null)
      setSaving(false)
      return
    }

    setForm(toFormState(payment))
    setError(null)
    setSaving(false)
  }, [open, payment])

  const selectedSale = useMemo(
    () => sales.find((sale) => sale.id === form.saleId),
    [sales, form.saleId],
  )

  const maxPayable = useMemo(() => {
    if (!selectedSale) return 0

    if (payment && payment.saleId === selectedSale.id) {
      return roundMoney(selectedSale.outstandingAmount + payment.amount)
    }

    return selectedSale.outstandingAmount
  }, [selectedSale, payment])

  const payableSales = useMemo(() => {
    return sales.filter((sale) => {
      if (payment && sale.id === payment.saleId) return true
      return sale.outstandingAmount > 0.001
    })
  }, [sales, payment])

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handleSaleChange(saleId: string) {
    const sale = sales.find((item) => item.id === saleId)
    setForm((prev) => ({
      ...prev,
      saleId,
      amount:
        sale && sale.outstandingAmount > 0
          ? String(
              payment && payment.saleId === saleId
                ? roundMoney(sale.outstandingAmount + payment.amount)
                : sale.outstandingAmount,
            )
          : '',
    }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSaving(true)

    try {
      if (!form.saleId) {
        throw new Error('Please select a sale.')
      }

      const amount = Number(form.amount)
      if (Number.isNaN(amount) || amount <= 0) {
        throw new Error('Payment amount must be greater than zero.')
      }
      if (amount > maxPayable + 0.001) {
        throw new Error(
          `Payment exceeds outstanding balance of ${formatCurrency(maxPayable)}.`,
        )
      }
      if (!form.paymentDate) {
        throw new Error('Payment date is required.')
      }

      const input: PaymentInput = {
        saleId: form.saleId,
        amount: roundMoney(amount),
        paymentDate: toStoredPaymentDate(form.paymentDate),
        paymentMethod: form.paymentMethod,
        notes: form.notes.trim() || undefined,
      }

      await onSubmit(input)
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save payment.')
    } finally {
      setSaving(false)
    }
  }

  const isEditing = Boolean(payment)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <form onSubmit={handleSubmit} className="flex max-h-[92vh] flex-col">
        <DialogHeader
          title={isEditing ? 'Edit Payment' : 'Add Payment'}
          description="Record cash collected against an existing sale. Outstanding balance cannot be exceeded."
          onClose={() => onOpenChange(false)}
        />

        <DialogBody className="space-y-4">
          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          {payableSales.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              There are no sales with an outstanding balance. Create a sale
              first, or wait until a partially unpaid sale exists.
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="payment-sale">Sale *</Label>
            <Select
              id="payment-sale"
              value={form.saleId}
              onChange={(event) => handleSaleChange(event.target.value)}
              required
              disabled={payableSales.length === 0}
            >
              <option value="" disabled>
                Select a sale
              </option>
              {payableSales.map((sale) => {
                const selectableOutstanding =
                  payment && payment.saleId === sale.id
                    ? roundMoney(sale.outstandingAmount + payment.amount)
                    : sale.outstandingAmount

                return (
                  <option key={sale.id} value={sale.id}>
                    {formatDate(sale.saleDate)} · {sale.productNameSnapshot}
                    {sale.customerName ? ` · ${sale.customerName}` : ''} · due{' '}
                    {formatCurrency(selectableOutstanding)}
                  </option>
                )
              })}
            </Select>
          </div>

          {selectedSale ? (
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Sale Total
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatCurrency(selectedSale.totalRevenue)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Already Collected
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatCurrency(
                    payment && payment.saleId === selectedSale.id
                      ? roundMoney(
                          selectedSale.collectedAmount - payment.amount,
                        )
                      : selectedSale.collectedAmount,
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Max Payable Now
                </p>
                <p className="mt-1 text-sm font-semibold text-amber-700">
                  {formatCurrency(maxPayable)}
                </p>
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="payment-amount">Payment Amount (TRY) *</Label>
              <Input
                id="payment-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(event) => updateField('amount', event.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment-date">Payment Date *</Label>
              <Input
                id="payment-date"
                type="date"
                value={form.paymentDate}
                onChange={(event) =>
                  updateField('paymentDate', event.target.value)
                }
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment-method">Payment Method *</Label>
            <Select
              id="payment-method"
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

          <div className="space-y-2">
            <Label htmlFor="payment-notes">Notes</Label>
            <Textarea
              id="payment-notes"
              value={form.notes}
              onChange={(event) => updateField('notes', event.target.value)}
              placeholder="Optional payment notes"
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
          <Button
            type="submit"
            disabled={saving || payableSales.length === 0}
          >
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Payment'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  )
}
