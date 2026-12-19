import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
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
import type { MonthlyFinancialPoint } from '@/types'
import { ChartColumn } from 'lucide-react'

interface RevenueProfitChartProps {
  data: MonthlyFinancialPoint[]
  loading?: boolean
}

export function RevenueProfitChart({ data, loading }: RevenueProfitChartProps) {
  const hasActivity = data.some(
    (point) => point.revenue > 0 || point.netProfit !== 0 || point.expenses > 0,
  )

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Revenue & Profit</CardTitle>
        <CardDescription>
          Last 6 months based on recorded sales and expenses.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-72 w-full" />
        ) : !hasActivity ? (
          <EmptyState
            icon={ChartColumn}
            title="No chart data yet"
            description="Record sales and expenses to see monthly revenue and profit trends."
            className="py-16"
          />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(value: number) => {
                    if (Math.abs(value) >= 1000) {
                      return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`
                    }
                    return String(value)
                  }}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value ?? 0))}
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: '#e2e8f0',
                    boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="grossProfit"
                  name="Gross Profit"
                  stroke="#0284c7"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="netProfit"
                  name="Net Profit"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
