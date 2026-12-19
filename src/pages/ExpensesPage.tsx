import { Plus, Receipt, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ExpenseFormDialog } from '@/components/expenses/ExpenseFormDialog'
import { ExpenseSummaryCards } from '@/components/expenses/ExpenseSummaryCards'
import { ExpensesTable } from '@/components/expenses/ExpensesTable'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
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
  createExpense,
  deleteExpense,
  getAllExpenses,
  updateExpense,
} from '@/db/services/expenses'
import { useLiveQuery } from '@/hooks/useLiveQuery'
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  type Expense,
  type ExpenseCategory,
  type ExpenseInput,
  type PaymentMethod,
} from '@/types'
import { formatCurrency } from '@/lib/format'
import { buildExpenseCategoryBreakdown } from '@/utils/analytics'
import { isDateInRange, resolveDateRange } from '@/utils/date-range'
import { roundMoney } from '@/utils/finance'

type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'

export function ExpensesPage() {
  const { data: expenses, loading, error } = useLiveQuery(
    () => getAllExpenses(),
    [],
  )

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>(
    'all',
  )
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('date-desc')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const filteredExpenses = useMemo(() => {
    const list = expenses ?? []
    const query = search.trim().toLowerCase()
    const range = { from: dateFrom || null, to: dateTo || null }

    const filtered = list.filter((expense) => {
      const matchesSearch =
        !query ||
        expense.title.toLowerCase().includes(query) ||
        expense.description.toLowerCase().includes(query) ||
        (expense.notes?.toLowerCase().includes(query) ?? false)
      const matchesCategory =
        categoryFilter === 'all' || expense.category === categoryFilter
      const matchesMethod =
        methodFilter === 'all' || expense.paymentMethod === methodFilter
      const matchesDate = isDateInRange(expense.date, range)
      return matchesSearch && matchesCategory && matchesMethod && matchesDate
    })

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return a.date.localeCompare(b.date)
        case 'amount-desc':
          return b.amount - a.amount
        case 'amount-asc':
          return a.amount - b.amount
        case 'date-desc':
        default:
          return b.date.localeCompare(a.date)
      }
    })
  }, [
    expenses,
    search,
    categoryFilter,
    methodFilter,
    dateFrom,
    dateTo,
    sortBy,
  ])

  const summary = useMemo(() => {
    const list = expenses ?? []
    const weekRange = resolveDateRange('week')
    const monthRange = resolveDateRange('month')

    return {
      totalExpenses: roundMoney(
        list.reduce((sum, expense) => sum + expense.amount, 0),
      ),
      thisMonth: roundMoney(
        list
          .filter((expense) => isDateInRange(expense.date, monthRange))
          .reduce((sum, expense) => sum + expense.amount, 0),
      ),
      thisWeek: roundMoney(
        list
          .filter((expense) => isDateInRange(expense.date, weekRange))
          .reduce((sum, expense) => sum + expense.amount, 0),
      ),
      expenseCount: list.length,
    }
  }, [expenses])

  const categoryBreakdown = useMemo(
    () => buildExpenseCategoryBreakdown(filteredExpenses),
    [filteredExpenses],
  )

  const monthlySummary = useMemo(() => {
    const map = new Map<string, number>()
    for (const expense of filteredExpenses) {
      const key = expense.date.slice(0, 7)
      map.set(key, roundMoney((map.get(key) ?? 0) + expense.amount))
    }
    return [...map.entries()]
      .map(([month, amount]) => ({ month, amount }))
      .sort((a, b) => b.month.localeCompare(a.month))
      .slice(0, 6)
  }, [filteredExpenses])

  async function handleSubmit(input: ExpenseInput) {
    setActionError(null)
    if (editingExpense) {
      await updateExpense(editingExpense.id, input)
      setSuccessMessage('Expense updated.')
      return
    }
    await createExpense(input)
    setSuccessMessage('Expense created.')
  }

  async function handleDelete(expense: Expense) {
    const confirmed = window.confirm(
      `Delete expense "${expense.title}"? This cannot be undone.`,
    )
    if (!confirmed) return

    try {
      setActionError(null)
      await deleteExpense(expense.id)
      setSuccessMessage('Expense deleted.')
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete expense.',
      )
    }
  }

  const totalCount = expenses?.length ?? 0
  const showingCount = filteredExpenses.length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses"
        description="Track additional business costs separately from production costs on sales."
        actions={
          <Button
            onClick={() => {
              setEditingExpense(null)
              setDialogOpen(true)
              setActionError(null)
              setSuccessMessage(null)
            }}
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        }
      />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error.message}
        </div>
      ) : null}
      {actionError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {actionError}
        </div>
      ) : null}
      {successMessage ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMessage}
        </div>
      ) : null}

      <ExpenseSummaryCards
        totalExpenses={summary.totalExpenses}
        thisMonth={summary.thisMonth}
        thisWeek={summary.thisWeek}
        expenseCount={summary.expenseCount}
        loading={loading}
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="gap-4">
            <div>
              <CardTitle>Expense records</CardTitle>
              <CardDescription>
                {loading
                  ? 'Loading expenses...'
                  : `Showing ${showingCount} of ${totalCount} expenses`}
              </CardDescription>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              <div className="relative md:col-span-2 xl:col-span-3">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search expenses..."
                  className="pl-9"
                />
              </div>

              <Select
                value={categoryFilter}
                onChange={(event) =>
                  setCategoryFilter(
                    event.target.value as 'all' | ExpenseCategory,
                  )
                }
                aria-label="Filter by category"
              >
                <option value="all">All categories</option>
                {EXPENSE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>

              <Select
                value={methodFilter}
                onChange={(event) =>
                  setMethodFilter(event.target.value as 'all' | PaymentMethod)
                }
                aria-label="Filter by payment method"
              >
                <option value="all">All payment methods</option>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </Select>

              <Select
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value as SortOption)
                }
                aria-label="Sort expenses"
              >
                <option value="date-desc">Date: newest</option>
                <option value="date-asc">Date: oldest</option>
                <option value="amount-desc">Amount: high to low</option>
                <option value="amount-asc">Amount: low to high</option>
              </Select>

              <Input
                type="date"
                value={dateFrom}
                onChange={(event) => setDateFrom(event.target.value)}
                aria-label="From date"
              />
              <Input
                type="date"
                value={dateTo}
                onChange={(event) => setDateTo(event.target.value)}
                aria-label="To date"
              />
            </div>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </div>
            ) : totalCount === 0 ? (
              <EmptyState
                icon={Receipt}
                title="No expenses yet"
                description="Log shipping, rent, advertising, and other business costs here."
                action={
                  <Button
                    onClick={() => {
                      setEditingExpense(null)
                      setDialogOpen(true)
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Add Expense
                  </Button>
                }
              />
            ) : showingCount === 0 ? (
              <EmptyState
                icon={Search}
                title="No matching expenses"
                description="Try adjusting search or filters."
              />
            ) : (
              <ExpensesTable
                expenses={filteredExpenses}
                onEdit={(expense) => {
                  setEditingExpense(expense)
                  setDialogOpen(true)
                  setActionError(null)
                  setSuccessMessage(null)
                }}
                onDelete={handleDelete}
              />
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Category breakdown</CardTitle>
              <CardDescription>
                Based on currently filtered expenses.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {categoryBreakdown.length === 0 ? (
                <p className="text-sm text-slate-500">No expense data.</p>
              ) : (
                <ul className="space-y-3">
                  {categoryBreakdown.map((row) => (
                    <li
                      key={row.category}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="text-slate-600">{row.category}</span>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(row.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Monthly summary</CardTitle>
              <CardDescription>Recent months from filtered set.</CardDescription>
            </CardHeader>
            <CardContent>
              {monthlySummary.length === 0 ? (
                <p className="text-sm text-slate-500">No monthly totals yet.</p>
              ) : (
                <ul className="space-y-3">
                  {monthlySummary.map((row) => (
                    <li
                      key={row.month}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="text-slate-600">{row.month}</span>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(row.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ExpenseFormDialog
        open={dialogOpen}
        expense={editingExpense}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditingExpense(null)
        }}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
