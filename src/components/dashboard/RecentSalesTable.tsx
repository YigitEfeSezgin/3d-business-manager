import { ShoppingCart } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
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

interface RecentSalesTableProps {
  sales: SaleWithPaymentStatus[]
  loading?: boolean
}

const statusVariant: Record<
  PaymentStatus,
  'success' | 'warning' | 'secondary'
> = {
  Paid: 'success',
  'Partially Paid': 'warning',
  Pending: 'secondary',
}

export function RecentSalesTable({ sales, loading }: RecentSalesTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Sales</CardTitle>
        <CardDescription>
          Latest orders with snapshot pricing and derived payment status.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : sales.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No sales recorded"
            description="Once you add sales in Phase 3, they will appear here with payment status."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Collected</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.map((sale) => (
                <TableRow key={sale.id}>
                  <TableCell>{formatDate(sale.saleDate)}</TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium text-slate-900">
                        {sale.productNameSnapshot}
                      </p>
                      <p className="text-xs text-slate-500">
                        {sale.materialTypeSnapshot}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>{sale.customerName ?? '—'}</TableCell>
                  <TableCell>{sale.quantity}</TableCell>
                  <TableCell>{formatCurrency(sale.totalRevenue)}</TableCell>
                  <TableCell>{formatCurrency(sale.collectedAmount)}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[sale.paymentStatus]}>
                      {sale.paymentStatus}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
