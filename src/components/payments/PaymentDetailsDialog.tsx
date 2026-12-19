import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from '@/components/ui/dialog'
import { formatCurrency, formatDate } from '@/lib/format'
import type { PaymentStatus, PaymentWithSaleContext } from '@/types'

interface PaymentDetailsDialogProps {
  open: boolean
  payment: PaymentWithSaleContext | null
  onOpenChange: (open: boolean) => void
  onEdit: (payment: PaymentWithSaleContext) => void
}

const statusVariant: Record<
  PaymentStatus,
  'success' | 'warning' | 'secondary'
> = {
  Paid: 'success',
  'Partially Paid': 'warning',
  Pending: 'secondary',
}

function DetailRow({
  label,
  value,
}: {
  label: string
  value: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-3 last:border-0">
      <p className="text-sm text-slate-500">{label}</p>
      <div className="text-right text-sm font-medium text-slate-900">{value}</div>
    </div>
  )
}

export function PaymentDetailsDialog({
  open,
  payment,
  onOpenChange,
  onEdit,
}: PaymentDetailsDialogProps) {
  if (!payment) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader
        title="Payment Details"
        description="Read-only view of this payment record and its related sale."
        onClose={() => onOpenChange(false)}
      />
      <DialogBody>
        <DetailRow label="Payment Date" value={formatDate(payment.paymentDate)} />
        <DetailRow label="Product" value={payment.productNameSnapshot} />
        <DetailRow
          label="Customer"
          value={payment.customerName ?? '—'}
        />
        <DetailRow
          label="Sale Total"
          value={formatCurrency(payment.saleTotal)}
        />
        <DetailRow
          label="Payment Amount"
          value={formatCurrency(payment.amount)}
        />
        <DetailRow label="Payment Method" value={payment.paymentMethod} />
        <DetailRow
          label="Sale Collected"
          value={formatCurrency(payment.saleCollectedAmount)}
        />
        <DetailRow
          label="Remaining Balance"
          value={formatCurrency(payment.remainingBalance)}
        />
        <DetailRow
          label="Sale Status"
          value={
            <Badge variant={statusVariant[payment.paymentStatus]}>
              {payment.paymentStatus}
            </Badge>
          }
        />
        <DetailRow label="Notes" value={payment.notes ?? '—'} />
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
        <Button
          onClick={() => {
            onOpenChange(false)
            onEdit(payment)
          }}
        >
          Edit Payment
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
