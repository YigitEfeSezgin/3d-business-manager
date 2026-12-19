import { CreditCard } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/format'
import type { FinancialSummary, PaymentStatus } from '@/types'
import { cn } from '@/lib/utils'

interface PaymentOverviewProps {
  summary?: FinancialSummary
  statusCounts: Record<PaymentStatus, number>
  loading?: boolean
  totalSales: number
}

const statusStyles: Record<PaymentStatus, string> = {
  Paid: 'bg-emerald-500',
  'Partially Paid': 'bg-amber-500',
  Pending: 'bg-slate-400',
}

export function PaymentOverview({
  summary,
  statusCounts,
  loading,
  totalSales,
}: PaymentOverviewProps) {
  if (loading || !summary) {
    return <Skeleton className="h-full min-h-72" />
  }

  const totalStatus =
    statusCounts.Paid + statusCounts['Partially Paid'] + statusCounts.Pending

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Payment Overview</CardTitle>
        <CardDescription>
          Collected cash vs outstanding balances from payment records.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {totalSales === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No payments to track"
            description="Payment status is derived from sales and payment records."
            className="py-10"
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Collected
                </p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {formatCurrency(summary.totalCollected)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Outstanding
                </p>
                <p className="mt-2 text-lg font-bold text-amber-700">
                  {formatCurrency(summary.outstandingPayments)}
                </p>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700">Collection rate</span>
                <span className="text-slate-500">
                  {summary.totalRevenue > 0
                    ? `${Math.round((summary.totalCollected / summary.totalRevenue) * 100)}%`
                    : '0%'}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-500 transition-all"
                  style={{
                    width: `${
                      summary.totalRevenue > 0
                        ? Math.min(
                            (summary.totalCollected / summary.totalRevenue) * 100,
                            100,
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            <div className="space-y-3">
              {(Object.keys(statusCounts) as PaymentStatus[]).map((status) => {
                const count = statusCounts[status]
                const width =
                  totalStatus > 0 ? Math.round((count / totalStatus) * 100) : 0
                return (
                  <div key={status}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="text-slate-600">{status}</span>
                      <span className="font-medium text-slate-800">
                        {count} · {width}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn('h-full rounded-full', statusStyles[status])}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
