import { History, Pencil, Scale, Trash2 } from 'lucide-react'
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
  formatDate,
  formatNumber,
  formatWeightGrams,
} from '@/lib/format'
import type { Material, StockStatus } from '@/types'
import { getMaterialMetrics } from '@/utils/materials'

interface MaterialsTableProps {
  materials: Material[]
  onEdit: (material: Material) => void
  onDelete: (material: Material) => void
  onStock: (material: Material) => void
  onHistory: (material: Material) => void
}

function stockBadgeVariant(
  status: StockStatus,
): 'success' | 'warning' | 'danger' {
  if (status === 'In Stock') return 'success'
  if (status === 'Low Stock') return 'warning'
  return 'danger'
}

export function MaterialsTable({
  materials,
  onEdit,
  onDelete,
  onStock,
  onHistory,
}: MaterialsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Material</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Brand / Color</TableHead>
          <TableHead>Stock</TableHead>
          <TableHead>Min</TableHead>
          <TableHead>Price / kg</TableHead>
          <TableHead>Price / g</TableHead>
          <TableHead>Stock Value</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {materials.map((material) => {
          const metrics = getMaterialMetrics(material)
          return (
            <TableRow key={material.id}>
              <TableCell>
                <div className="min-w-36">
                  <p className="font-medium text-slate-900">{material.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Purchased {formatDate(material.purchaseDate)}
                  </p>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="secondary">{material.materialType}</Badge>
              </TableCell>
              <TableCell>
                <div>
                  <p className="text-sm text-slate-800">{material.brand}</p>
                  <p className="text-xs text-slate-500">{material.color}</p>
                </div>
              </TableCell>
              <TableCell>
                {formatWeightGrams(material.remainingWeightGrams)}
              </TableCell>
              <TableCell>{formatNumber(material.minStockGrams)} g</TableCell>
              <TableCell>{formatCurrency(material.purchasePrice)}</TableCell>
              <TableCell>{formatCurrency(metrics.pricePerGram)}</TableCell>
              <TableCell>{formatCurrency(metrics.stockValue)}</TableCell>
              <TableCell>
                <Badge variant={stockBadgeVariant(metrics.stockStatus)}>
                  {metrics.stockStatus}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onStock(material)}
                    aria-label={`Adjust stock for ${material.name}`}
                    title="Stock movement"
                  >
                    <Scale className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onHistory(material)}
                    aria-label={`Stock history for ${material.name}`}
                    title="Stock history"
                  >
                    <History className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onEdit(material)}
                    aria-label={`Edit ${material.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() => onDelete(material)}
                    aria-label={`Delete ${material.name}`}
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
