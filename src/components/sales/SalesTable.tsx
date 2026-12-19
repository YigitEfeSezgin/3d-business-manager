import { Pencil, Trash2 } from 'lucide-react'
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
import type { PaymentStatus, SaleWithPaymentStatus } from '@/types'
import { cn } from '@/lib/utils'

interface SalesTableProps {
  sales: SaleWithPaymentStatus[]
  onEdit: (sale: SaleWithPaymentStatus) => void
  onDelete: (sale: SaleWithPaymentStatus) => void
}

const statusVariant: Record<
  PaymentStatus,
  'success' | 'warning' | 'secondary'
> = {
  Paid: 'success',
  'Partially Paid': 'warning',
  Pending: 'secondary',
}

export function SalesTable({ sales, onEdit, onDelete }: SalesTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Sale Date</TableHead>
          <TableHead>Product Name</TableHead>
          <TableHead>Customer Name</TableHead>
          <TableHead>Quantity</TableHead>
          <TableHead>Total Revenue</TableHead>
          <TableHead>Total Cost</TableHead>
          <TableHead>Gross Profit</TableHead>
          <TableHead>Payment Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sales.map((sale) => (
          <TableRow key={sale.id}>
            <TableCell>{formatDate(sale.saleDate)}</TableCell>
            <TableCell>
              <div className="min-w-40">
                <p className="font-medium text-slate-900">
                  {sale.productNameSnapshot}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {sale.materialTypeSnapshot} ·{' '}
                  {formatCurrency(sale.unitSellingPrice)} each
                </p>
              </div>
            </TableCell>
            <TableCell>{sale.customerName ?? '—'}</TableCell>
            <TableCell>{sale.quantity}</TableCell>
            <TableCell>{formatCurrency(sale.totalRevenue)}</TableCell>
            <TableCell>{formatCurrency(sale.totalCost)}</TableCell>
            <TableCell>
              <span
                className={cn(
                  'font-medium',
                  sale.grossProfit < 0 ? 'text-rose-600' : 'text-emerald-700',
                )}
              >
                {formatCurrency(sale.grossProfit)}
              </span>
            </TableCell>
            <TableCell>
              <Badge variant={statusVariant[sale.paymentStatus]}>
                {sale.paymentStatus}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => onEdit(sale)}
                  aria-label={`Edit sale of ${sale.productNameSnapshot}`}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  onClick={() => onDelete(sale)}
                  aria-label={`Delete sale of ${sale.productNameSnapshot}`}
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
