import {
  BadgeTurkishLira,
  CircleDollarSign,
  Clock3,
  Split,
  Wallet,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'

interface PaymentSummaryCardsProps {
  totalRevenue: number
  totalCollected: number
  totalOutstanding: number
  pendingSales: number
  partiallyPaidSales: number
  loading?: boolean
}

const cards = [
  {
    key: 'revenue',
    label: 'Total Revenue',
    icon: CircleDollarSign,
    accent: 'from-teal-500/15 to-teal-500/5 text-teal-700',
  },
  {
    key: 'collected',
    label: 'Total Collected',
    icon: Wallet,
    accent: 'from-emerald-500/15 to-emerald-500/5 text-emerald-700',
  },
  {
    key: 'outstanding',
    label: 'Total Outstanding',
    icon: BadgeTurkishLira,
    accent: 'from-amber-500/15 to-amber-500/5 text-amber-700',
  },
  {
    key: 'pending',
    label: 'Pending Sales',
    icon: Clock3,
    accent: 'from-slate-500/15 to-slate-500/5 text-slate-700',
  },
  {
    key: 'partial',
    label: 'Partially Paid Sales',
    icon: Split,
    accent: 'from-sky-500/15 to-sky-500/5 text-sky-700',
  },
] as const

export function PaymentSummaryCards({
  totalRevenue,
  totalCollected,
  totalOutstanding,
  pendingSales,
  partiallyPaidSales,
  loading,
}: PaymentSummaryCardsProps) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-28" />
        ))}
      </div>
    )
  }

  const values = {
    revenue: formatCurrency(totalRevenue),
    collected: formatCurrency(totalCollected),
    outstanding: formatCurrency(totalOutstanding),
    pending: String(pendingSales),
    partial: String(partiallyPaidSales),
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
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
                  <p
                    className={cn(
                      'mt-2 text-xl font-bold tracking-tight text-slate-900',
                      card.key === 'outstanding' && totalOutstanding > 0
                        ? 'text-amber-700'
                        : null,
                    )}
                  >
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
