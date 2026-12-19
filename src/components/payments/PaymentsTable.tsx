import { Eye, Pencil, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCurrency, formatDate } from '@/lib/format'
import type { PaymentStatus, PaymentWithSaleContext } from '@/types'

interface PaymentsTableProps {
  payments: PaymentWithSaleContext[]
  onView: (payment: PaymentWithSaleContext) => void
  onEdit: (payment: PaymentWithSaleContext) => void
  onDelete: (payment: PaymentWithSaleContext) => void
}

const statusVariant: Record<
  PaymentStatus,
  'success' | 'warning' | 'secondary'
> = {
  Paid: 'success',
  'Partially Paid': 'warning',
  Pending: 'secondary',
}

export function PaymentsTable({
  payments,
  onView,
  onEdit,
  onDelete,
}: PaymentsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Payment Date</TableHead>
          <TableHead>Product Name</TableHead>
          <TableHead>Customer Name</TableHead>
          <TableHead>Sale Total</TableHead>
          <TableHead>Payment Amount</TableHead>
          <TableHead>Payment Method</TableHead>
          <TableHead>Remaining Balance</TableHead>
          <TableHead>Payment Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {payments.map((payment) => (
          <TableRow key={payment.id}>
            <TableCell>{formatDate(payment.paymentDate)}</TableCell>
            <TableCell>
              <p className="font-medium text-slate-900">
                {payment.productNameSnapshot}
              </p>
            </TableCell>
            <TableCell>{payment.customerName ?? '—'}</TableCell>
            <TableCell>{formatCurrency(payment.saleTotal)}</TableCell>
            <TableCell className="font-medium text-emerald-700">
              {formatCurrency(payment.amount)}
            </TableCell>
            <TableCell>
              <Badge variant="outline">{payment.paymentMethod}</Badge>
            </TableCell>
            <TableCell>
              {formatCurrency(payment.remainingBalance)}
            </TableCell>
            <TableCell>
              <Badge variant={statusVariant[payment.paymentStatus]}>
                {payment.paymentStatus}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => onView(payment)}
                  aria-label={`View payment for ${payment.productNameSnapshot}`}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => onEdit(payment)}
                  aria-label={`Edit payment for ${payment.productNameSnapshot}`}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  onClick={() => onDelete(payment)}
                  aria-label={`Delete payment for ${payment.productNameSnapshot}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
