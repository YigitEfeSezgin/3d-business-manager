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
import { formatCurrency, formatDate } from '@/lib/format'
import type { Expense } from '@/types'

interface ExpensesTableProps {
  expenses: Expense[]
  onEdit: (expense: Expense) => void
  onDelete: (expense: Expense) => void
}

export function ExpensesTable({
  expenses,
  onEdit,
  onDelete,
}: ExpensesTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Payment Method</TableHead>
          <TableHead>Description</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {expenses.map((expense) => (
          <TableRow key={expense.id}>
            <TableCell>
              <div className="min-w-36">
                <p className="font-medium text-slate-900">{expense.title}</p>
                {expense.notes ? (
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                    {expense.notes}
                  </p>
                ) : null}
              </div>
            </TableCell>
            <TableCell>
              <Badge variant="secondary">{expense.category}</Badge>
            </TableCell>
            <TableCell className="font-medium text-slate-900">
              {formatCurrency(expense.amount)}
            </TableCell>
            <TableCell>{formatDate(expense.date)}</TableCell>
            <TableCell>{expense.paymentMethod}</TableCell>
            <TableCell>
              <span className="line-clamp-2 text-slate-600">
                {expense.description || '—'}
              </span>
            </TableCell>
            <TableCell>
              <div className="flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => onEdit(expense)}
                  aria-label={`Edit ${expense.title}`}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  onClick={() => onDelete(expense)}
                  aria-label={`Delete ${expense.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
