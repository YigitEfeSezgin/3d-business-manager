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
import {
  formatCurrency,
  formatPercent,
  formatWeightGrams,
} from '@/lib/format'
import type { Product } from '@/types'
import { calculateProductEconomics } from '@/utils/finance'
import { cn } from '@/lib/utils'

interface ProductsTableProps {
  products: Product[]
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
}

export function ProductsTable({
  products,
  onEdit,
  onDelete,
}: ProductsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Product Name</TableHead>
          <TableHead>Material</TableHead>
          <TableHead>Weight</TableHead>
          <TableHead>Production Cost</TableHead>
          <TableHead>Selling Price</TableHead>
          <TableHead>Expected Profit</TableHead>
          <TableHead>Profit Margin</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((product) => {
          const economics = calculateProductEconomics(
            product.unitSellingPrice,
            product.unitProductionCost,
          )

          return (
            <TableRow key={product.id}>
              <TableCell>
                <div className="min-w-40">
                  <p className="font-medium text-slate-900">{product.name}</p>
                  {product.description ? (
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                      {product.description}
                    </p>
                  ) : null}
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="secondary">{product.materialType}</Badge>
              </TableCell>
              <TableCell>
                {formatWeightGrams(product.filamentWeightGrams)}
              </TableCell>
              <TableCell>
                {formatCurrency(product.unitProductionCost)}
              </TableCell>
              <TableCell>{formatCurrency(product.unitSellingPrice)}</TableCell>
              <TableCell>
                <span
                  className={cn(
                    'font-medium',
                    economics.expectedProfit < 0
                      ? 'text-rose-600'
                      : 'text-emerald-700',
                  )}
                >
                  {formatCurrency(economics.expectedProfit)}
                </span>
              </TableCell>
              <TableCell>{formatPercent(economics.profitMargin)}</TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onEdit(product)}
                    aria-label={`Edit ${product.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() => onDelete(product)}
                    aria-label={`Delete ${product.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
