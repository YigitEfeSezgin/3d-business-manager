import { FinancialSummaryCards } from '@/components/dashboard/FinancialSummaryCards'
import { PaymentOverview } from '@/components/dashboard/PaymentOverview'
import { RecentSalesTable } from '@/components/dashboard/RecentSalesTable'
import { RevenueProfitChart } from '@/components/dashboard/RevenueProfitChart'
import { PageHeader } from '@/components/layout/PageHeader'
import { db } from '@/db/database'
import { useLiveQuery } from '@/hooks/useLiveQuery'
import {
  buildMonthlyFinancialSeries,
  calculateFinancialSummary,
  countPaymentStatuses,
  enrichSaleWithPayments,
} from '@/utils/finance'

export function DashboardPage() {
  const { data, loading, error } = useLiveQuery(async () => {
    const [sales, payments, expenses] = await Promise.all([
      db.sales.orderBy('saleDate').reverse().toArray(),
      db.payments.toArray(),
      db.expenses.toArray(),
    ])

    const enrichedSales = sales.map((sale) =>
      enrichSaleWithPayments(sale, payments),
    )
    const summary = calculateFinancialSummary(sales, payments, expenses)
    const chartData = buildMonthlyFinancialSeries(sales, expenses, 6)
    const statusCounts = countPaymentStatuses(enrichedSales)

    return {
      summary,
      chartData,
      recentSales: enrichedSales.slice(0, 8),
      statusCounts,
      totalSales: sales.length,
    }
  }, [])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Financial performance for your 3D printing business. All figures come from local IndexedDB records."
      />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error.message}
        </div>
      ) : null}

      <FinancialSummaryCards summary={data?.summary} loading={loading} />

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <RevenueProfitChart data={data?.chartData ?? []} loading={loading} />
        </div>
        <div className="xl:col-span-2">
          <PaymentOverview
            summary={data?.summary}
            statusCounts={
              data?.statusCounts ?? {
                Paid: 0,
                'Partially Paid': 0,
                Pending: 0,
              }
            }
            loading={loading}
            totalSales={data?.totalSales ?? 0}
          />
        </div>
      </div>

      <RecentSalesTable sales={data?.recentSales ?? []} loading={loading} />
    </div>
  )
}
