import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartColumn } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { db } from '@/db/database'
import { useLiveQuery } from '@/hooks/useLiveQuery'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  buildAnalyticsTimeSeries,
  buildExpenseCategoryBreakdown,
  buildOutstandingSalesReport,
  buildPaymentMethodBreakdown,
  buildProductPerformance,
  calculateAnalyticsMetrics,
  filterByDateRange,
  type TimeSeriesPoint,
} from '@/utils/analytics'
import {
  resolveDateRange,
  type DatePreset,
} from '@/utils/date-range'

const PIE_COLORS = ['#0d9488', '#0284c7', '#059669', '#d97706', '#e11d48', '#6366f1', '#64748b']

function formatAxisTick(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`
  }
  return String(value)
}

export function AnalyticsPage() {
  const [preset, setPreset] = useState<DatePreset>('month')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')

  const range = useMemo(
    () => resolveDateRange(preset, customFrom, customTo),
    [preset, customFrom, customTo],
  )

  const { data, loading, error } = useLiveQuery(async () => {
    const [sales, payments, expenses] = await Promise.all([
      db.sales.toArray(),
      db.payments.toArray(),
      db.expenses.toArray(),
    ])

    const filteredSales = filterByDateRange(
      sales,
      (sale) => sale.saleDate,
      range,
    )
    const filteredPayments = filterByDateRange(
      payments,
      (payment) => payment.paymentDate,
      range,
    )
    const filteredExpenses = filterByDateRange(
      expenses,
      (expense) => expense.date,
      range,
    )

    const metrics = calculateAnalyticsMetrics(
      filteredSales,
      filteredPayments,
      filteredExpenses,
    )
    const series = buildAnalyticsTimeSeries(
      filteredSales,
      filteredPayments,
      filteredExpenses,
    )
    const products = buildProductPerformance(filteredSales)
    const expenseCategories = buildExpenseCategoryBreakdown(filteredExpenses)
    const paymentMethods = buildPaymentMethodBreakdown(filteredPayments)
    const outstanding = buildOutstandingSalesReport(
      filteredSales,
      filteredPayments,
    )

    return {
      metrics,
      series,
      products,
      expenseCategories,
      paymentMethods,
      outstanding,
      topSelling: [...products].sort((a, b) => b.quantitySold - a.quantitySold),
      mostProfitable: [...products].sort(
        (a, b) => b.grossProfit - a.grossProfit,
      ),
    }
  }, [range.from, range.to])

  const metrics = data?.metrics
  const hasFinancialActivity =
    (metrics?.numberOfSales ?? 0) > 0 ||
    (metrics?.totalCollected ?? 0) > 0 ||
    (metrics?.additionalExpenses ?? 0) > 0

  const metricCards = [
    { label: 'Total Revenue', value: metrics?.totalRevenue },
    { label: 'Total Collected', value: metrics?.totalCollected },
    { label: 'Outstanding Amount', value: metrics?.outstandingAmount },
    { label: 'Production Costs', value: metrics?.productionCosts },
    { label: 'Gross Profit', value: metrics?.grossProfit },
    { label: 'Additional Expenses', value: metrics?.additionalExpenses },
    { label: 'Net Profit', value: metrics?.netProfit },
    { label: 'Number of Sales', value: metrics?.numberOfSales, plain: true },
    {
      label: 'Average Sale Value',
      value: metrics?.averageSaleValue,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Date-filtered financial metrics and reports from your local IndexedDB records."
      />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error.message}
        </div>
      ) : null}

      <Card>
        <CardHeader className="gap-4">
          <div>
            <CardTitle>Date range</CardTitle>
            <CardDescription>
              All metrics and charts update to the selected period.
            </CardDescription>
          </div>
          <div className="grid gap-3 md:grid-cols-[1.2fr_1fr_1fr]">
            <Select
              value={preset}
              onChange={(event) =>
                setPreset(event.target.value as DatePreset)
              }
              aria-label="Date range preset"
            >
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
              <option value="all">All Time</option>
              <option value="custom">Custom Date Range</option>
            </Select>
            <Input
              type="date"
              value={customFrom}
              disabled={preset !== 'custom'}
              onChange={(event) => {
                setCustomFrom(event.target.value)
                setPreset('custom')
              }}
              aria-label="Custom from date"
            />
            <Input
              type="date"
              value={customTo}
              disabled={preset !== 'custom'}
              onChange={(event) => {
                setCustomTo(event.target.value)
                setPreset('custom')
              }}
              aria-label="Custom to date"
            />
          </div>
        </CardHeader>
      </Card>

      {loading || !metrics ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 9 }).map((_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {metricCards.map((card) => (
            <Card key={card.label}>
              <CardContent className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {card.label}
                </p>
                <p
                  className={cn(
                    'mt-2 text-xl font-bold tracking-tight text-slate-900',
                    typeof card.value === 'number' &&
                      card.value < 0 &&
                      !card.plain
                      ? 'text-rose-600'
                      : null,
                  )}
                >
                  {card.plain
                    ? formatNumber(Number(card.value ?? 0))
                    : formatCurrency(Number(card.value ?? 0))}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && !hasFinancialActivity ? (
        <EmptyState
          icon={ChartColumn}
          title="No analytics data for this period"
          description="Record sales, payments, or expenses — or choose a wider date range."
        />
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <AnalyticsLineCard
          title="Revenue over time"
          description="Completed sales revenue by month."
          loading={loading}
          data={data?.series ?? []}
          series={[{ key: 'revenue', name: 'Revenue', color: '#0d9488' }]}
        />
        <AnalyticsLineCard
          title="Collected payments over time"
          description="Actual payment records by month."
          loading={loading}
          data={data?.series ?? []}
          series={[{ key: 'collected', name: 'Collected', color: '#0284c7' }]}
        />
        <AnalyticsLineCard
          title="Expenses over time"
          description="Additional business expenses by month."
          loading={loading}
          data={data?.series ?? []}
          series={[{ key: 'expenses', name: 'Expenses', color: '#e11d48' }]}
        />
        <AnalyticsLineCard
          title="Gross profit & net profit"
          description="Gross profit minus additional expenses."
          loading={loading}
          data={data?.series ?? []}
          series={[
            { key: 'grossProfit', name: 'Gross Profit', color: '#0284c7' },
            { key: 'netProfit', name: 'Net Profit', color: '#059669' },
          ]}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Sales by product</CardTitle>
            <CardDescription>Revenue contribution by product.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-72 w-full" />
            ) : !(data?.products.length) ? (
              <EmptyState
                icon={ChartColumn}
                title="No product sales"
                description="Sales in this period will appear here."
                className="py-12"
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.products.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="productName"
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis
                      tickFormatter={formatAxisTick}
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      width={48}
                    />
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value ?? 0))}
                    />
                    <Bar dataKey="revenue" name="Revenue" fill="#0d9488" radius={6} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expenses by category</CardTitle>
            <CardDescription>Category totals for the selected range.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-72 w-full" />
            ) : !(data?.expenseCategories.length) ? (
              <EmptyState
                icon={ChartColumn}
                title="No expenses"
                description="Expense categories will appear here."
                className="py-12"
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.expenseCategories}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={({ name }) => String(name)}
                    >
                      {data.expenseCategories.map((_, index) => (
                        <Cell
                          key={index}
                          fill={PIE_COLORS[index % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value ?? 0))}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment methods distribution</CardTitle>
            <CardDescription>Collected amounts by method.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-72 w-full" />
            ) : !(data?.paymentMethods.length) ? (
              <EmptyState
                icon={ChartColumn}
                title="No payments"
                description="Payment method totals will appear here."
                className="py-12"
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.paymentMethods}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="method" tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis
                      tickFormatter={formatAxisTick}
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      width={48}
                    />
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value ?? 0))}
                    />
                    <Bar dataKey="amount" name="Collected" fill="#0284c7" radius={6} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly performance comparison</CardTitle>
            <CardDescription>Revenue vs net profit by month.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-72 w-full" />
            ) : !(data?.series.length) ? (
              <EmptyState
                icon={ChartColumn}
                title="No monthly data"
                description="Activity across months will appear here."
                className="py-12"
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis
                      tickFormatter={formatAxisTick}
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      width={48}
                    />
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value ?? 0))}
                    />
                    <Legend />
                    <Bar dataKey="revenue" name="Revenue" fill="#0d9488" radius={4} />
                    <Bar dataKey="netProfit" name="Net Profit" fill="#059669" radius={4} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ReportTable
          title="Best-selling products"
          description="Highest quantity sold in the selected range."
          loading={loading}
          rows={(data?.topSelling ?? []).slice(0, 8)}
          columns={[
            { key: 'productName', label: 'Product' },
            { key: 'quantitySold', label: 'Qty', format: 'number' },
            { key: 'revenue', label: 'Revenue', format: 'currency' },
          ]}
        />
        <ReportTable
          title="Most profitable products"
          description="Highest gross profit in the selected range."
          loading={loading}
          rows={(data?.mostProfitable ?? []).slice(0, 8)}
          columns={[
            { key: 'productName', label: 'Product' },
            { key: 'grossProfit', label: 'Gross Profit', format: 'currency' },
            { key: 'revenue', label: 'Revenue', format: 'currency' },
          ]}
        />
        <ReportTable
          title="Sales quantity by product"
          description="Units sold per product."
          loading={loading}
          rows={(data?.products ?? []).slice(0, 10)}
          columns={[
            { key: 'productName', label: 'Product' },
            { key: 'quantitySold', label: 'Qty', format: 'number' },
            { key: 'productionCost', label: 'Prod. Cost', format: 'currency' },
          ]}
        />
        <Card>
          <CardHeader>
            <CardTitle>Outstanding payments report</CardTitle>
            <CardDescription>
              Sales with remaining balances in this period.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-40 w-full" />
            ) : !(data?.outstanding.length) ? (
              <p className="text-sm text-slate-500">
                No outstanding balances for this period.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Outstanding</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.outstanding.slice(0, 10).map((row) => (
                    <TableRow key={row.saleId}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-slate-900">
                            {row.productName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {row.customerName || 'No customer'}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(row.saleDate)}</TableCell>
                      <TableCell className="font-medium text-amber-700">
                        {formatCurrency(row.outstandingAmount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function AnalyticsLineCard({
  title,
  description,
  loading,
  data,
  series,
}: {
  title: string
  description: string
  loading?: boolean
  data: TimeSeriesPoint[]
  series: Array<{
    key: keyof TimeSeriesPoint
    name: string
    color: string
  }>
}) {
  const hasData = data.some((point) =>
    series.some((item) => Number(point[item.key] ?? 0) !== 0),
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : !hasData ? (
          <EmptyState
            icon={ChartColumn}
            title="No data"
            description="Nothing to chart for this range."
            className="py-12"
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatAxisTick}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value ?? 0))}
                />
                <Legend />
                {series.map((item) => (
                  <Line
                    key={item.key}
                    type="monotone"
                    dataKey={item.key}
                    name={item.name}
                    stroke={item.color}
                    strokeWidth={2.5}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ReportTable<T extends { productId?: string }>({
  title,
  description,
  loading,
  rows,
  columns,
}: {
  title: string
  description: string
  loading?: boolean
  rows: T[]
  columns: Array<{
    key: keyof T & string
    label: string
    format?: 'currency' | 'number'
  }>
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-40 w-full" />
        ) : rows.length === 0 ? (
          <p className="text-sm text-slate-500">No records for this period.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key}>{column.label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => (
                <TableRow key={`${String(row.productId ?? index)}-${index}`}>
                  {columns.map((column) => {
                    const value = row[column.key]
                    let display: string
                    if (column.format === 'currency') {
                      display = formatCurrency(Number(value ?? 0))
                    } else if (column.format === 'number') {
                      display = formatNumber(Number(value ?? 0))
                    } else {
                      display = String(value ?? '—')
                    }
                    return <TableCell key={column.key}>{display}</TableCell>
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
