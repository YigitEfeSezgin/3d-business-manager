import {
  Banknote,
  CircleDollarSign,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/format'
import type { FinancialSummary } from '@/types'
import { cn } from '@/lib/utils'

interface FinancialSummaryCardsProps {
  summary?: FinancialSummary
  loading?: boolean
}

const cards = [
  {
    key: 'totalRevenue' as const,
    label: 'Total Revenue',
    icon: CircleDollarSign,
    accent: 'from-teal-500/15 to-teal-500/5 text-teal-700',
  },
  {
    key: 'grossProfit' as const,
    label: 'Gross Profit',
    icon: TrendingUp,
    accent: 'from-cyan-500/15 to-cyan-500/5 text-cyan-700',
  },
  {
    key: 'netProfit' as const,
    label: 'Net Profit',
    icon: Wallet,
    accent: 'from-emerald-500/15 to-emerald-500/5 text-emerald-700',
  },
  {
    key: 'totalCollected' as const,
    label: 'Total Collected',
    icon: Banknote,
    accent: 'from-sky-500/15 to-sky-500/5 text-sky-700',
  },
  {
    key: 'outstandingPayments' as const,
    label: 'Outstanding',
    icon: TrendingDown,
    accent: 'from-amber-500/15 to-amber-500/5 text-amber-700',
  },
]

export function FinancialSummaryCards({
  summary,
  loading,
}: FinancialSummaryCardsProps) {
  if (loading || !summary) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-28" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon
        const value = summary[card.key]
        return (
          <Card key={card.key} className="overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {card.label}
                  </p>
                  <p
                    className={cn(
                      'mt-2 text-xl font-bold tracking-tight',
                      value < 0 ? 'text-rose-600' : 'text-slate-900',
                    )}
                  >
                    {formatCurrency(value)}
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
