import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDate, formatWeightGrams } from '@/lib/format'
import type { Material, StockMovement } from '@/types'
import { History } from 'lucide-react'

interface StockHistoryDialogProps {
  open: boolean
  material: Material | null
  movements: StockMovement[]
  loading?: boolean
  onOpenChange: (open: boolean) => void
}

function movementLabel(type: StockMovement['type']): string {
  if (type === 'purchase') return 'Purchase / Addition'
  if (type === 'reduction') return 'Reduction'
  return 'Correction'
}

export function StockHistoryDialog({
  open,
  material,
  movements,
  loading,
  onOpenChange,
}: StockHistoryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader
        title="Stock Movement History"
        description={
          material
            ? `History for ${material.name}`
            : 'Material stock movement history'
        }
        onClose={() => onOpenChange(false)}
      />
      <DialogBody>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : movements.length === 0 ? (
          <EmptyState
            icon={History}
            title="No stock movements"
            description="Stock purchases, reductions, and corrections will appear here."
            className="py-10"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Previous</TableHead>
                <TableHead>New</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.map((movement) => (
                <TableRow key={movement.id}>
                  <TableCell>{formatDate(movement.date)}</TableCell>
                  <TableCell>{movementLabel(movement.type)}</TableCell>
                  <TableCell>
                    {formatWeightGrams(movement.quantityGrams)}
                  </TableCell>
                  <TableCell>
                    {formatWeightGrams(movement.previousStockGrams)}
                  </TableCell>
                  <TableCell>
                    {formatWeightGrams(movement.newStockGrams)}
                  </TableCell>
                  <TableCell>
                    <span className="line-clamp-2 text-slate-600">
                      {movement.notes || '—'}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
