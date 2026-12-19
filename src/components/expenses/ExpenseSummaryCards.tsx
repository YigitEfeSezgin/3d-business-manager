import { CalendarDays, Hash, Receipt, Wallet } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'

interface ExpenseSummaryCardsProps {
  totalExpenses: number
  thisMonth: number
  thisWeek: number
  expenseCount: number
  loading?: boolean
}

const cards = [
  {
    key: 'total',
    label: 'Total Expenses',
    icon: Wallet,
    accent: 'from-rose-500/15 to-rose-500/5 text-rose-700',
  },
  {
    key: 'month',
    label: 'This Month',
    icon: CalendarDays,
    accent: 'from-amber-500/15 to-amber-500/5 text-amber-700',
  },
  {
    key: 'week',
    label: 'This Week',
    icon: Receipt,
    accent: 'from-sky-500/15 to-sky-500/5 text-sky-700',
  },
  {
    key: 'count',
    label: 'Expense Count',
    icon: Hash,
    accent: 'from-slate-500/15 to-slate-500/5 text-slate-700',
  },
] as const

export function ExpenseSummaryCards({
  totalExpenses,
  thisMonth,
  thisWeek,
  expenseCount,
  loading,
}: ExpenseSummaryCardsProps) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28" />
        ))}
      </div>
    )
  }

  const values = {
    total: formatCurrency(totalExpenses),
    month: formatCurrency(thisMonth),
    week: formatCurrency(thisWeek),
    count: String(expenseCount),
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <Card key={card.key} className="overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                    {values[card.key]}
                  </p>
                </div>
                <div
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br',
                    card.accent,
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
