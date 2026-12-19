import { AlertTriangle, Boxes, Scale, Wallet } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

interface MaterialSummaryCardsProps {
  totalMaterials: number
  totalStockWeight: number
  totalStockValue: number
  lowStockCount: number
  loading?: boolean
}

const cards = [
  {
    key: 'materials',
    label: 'Total Materials',
    icon: Boxes,
    accent: 'from-teal-500/15 to-teal-500/5 text-teal-700',
  },
  {
    key: 'weight',
    label: 'Total Stock Weight',
    icon: Scale,
    accent: 'from-sky-500/15 to-sky-500/5 text-sky-700',
  },
  {
    key: 'value',
    label: 'Total Stock Value',
    icon: Wallet,
    accent: 'from-emerald-500/15 to-emerald-500/5 text-emerald-700',
  },
  {
    key: 'low',
    label: 'Low Stock Materials',
    icon: AlertTriangle,
    accent: 'from-amber-500/15 to-amber-500/5 text-amber-700',
  },
] as const

export function MaterialSummaryCards({
  totalMaterials,
  totalStockWeight,
  totalStockValue,
  lowStockCount,
  loading,
}: MaterialSummaryCardsProps) {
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
    materials: String(totalMaterials),
    weight: `${formatNumber(totalStockWeight)} g`,
    value: formatCurrency(totalStockValue),
    low: String(lowStockCount),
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
                  <p
                    className={cn(
                      'mt-2 text-xl font-bold tracking-tight text-slate-900',
                      card.key === 'low' && lowStockCount > 0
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
