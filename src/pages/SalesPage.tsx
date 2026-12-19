import { Plus, Search, ShoppingCart } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { SaleFormDialog } from '@/components/sales/SaleFormDialog'
import { SalesTable } from '@/components/sales/SalesTable'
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
import { db } from '@/db/database'
import { getAllProducts } from '@/db/services/products'
import {
  createSale,
  deleteSale,
  updateSale,
} from '@/db/services/sales'
import { useLiveQuery } from '@/hooks/useLiveQuery'
import type {
  PaymentStatus,
  Sale,
  SaleInput,
  SaleWithPaymentStatus,
} from '@/types'
import { enrichSaleWithPayments } from '@/utils/finance'

type SortOption =
  | 'date-desc'
  | 'date-asc'
  | 'revenue-desc'
  | 'revenue-asc'

type PaymentFilter = 'all' | PaymentStatus

export function SalesPage() {
  const {
    data,
    loading,
    error,
  } = useLiveQuery(async () => {
    const [sales, payments, products] = await Promise.all([
      db.sales.orderBy('saleDate').reverse().toArray(),
      db.payments.toArray(),
      getAllProducts(),
    ])

    const enrichedSales = sales.map((sale) =>
      enrichSaleWithPayments(sale, payments),
    )

    return { sales: enrichedSales, products }
  }, [])

  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all')
  const [sortBy, setSortBy] = useState<SortOption>('date-desc')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingSale, setEditingSale] = useState<Sale | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const sales = data?.sales ?? []
  const products = data?.products ?? []

  const filteredSales = useMemo(() => {
    const query = search.trim().toLowerCase()

    const filtered = sales.filter((sale) => {
      const matchesSearch =
        !query ||
        sale.productNameSnapshot.toLowerCase().includes(query) ||
        (sale.customerName?.toLowerCase().includes(query) ?? false)

      const saleDay = sale.saleDate.slice(0, 10)
      const matchesFrom = !dateFrom || saleDay >= dateFrom
      const matchesTo = !dateTo || saleDay <= dateTo
      const matchesPayment =
        paymentFilter === 'all' || sale.paymentStatus === paymentFilter

      return matchesSearch && matchesFrom && matchesTo && matchesPayment
    })

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return a.saleDate.localeCompare(b.saleDate)
        case 'revenue-desc':
          return b.totalRevenue - a.totalRevenue
        case 'revenue-asc':
          return a.totalRevenue - b.totalRevenue
        case 'date-desc':
        default:
          return b.saleDate.localeCompare(a.saleDate)
      }
    })
  }, [sales, search, dateFrom, dateTo, paymentFilter, sortBy])

  function openCreateDialog() {
    setEditingSale(null)
    setActionError(null)
    setDialogOpen(true)
  }

  function openEditDialog(sale: SaleWithPaymentStatus) {
    setEditingSale(sale)
    setActionError(null)
    setDialogOpen(true)
  }

  function handleDialogOpenChange(open: boolean) {
    setDialogOpen(open)
    if (!open) {
      setEditingSale(null)
    }
  }

  async function handleSubmit(input: SaleInput) {
    setActionError(null)
    if (editingSale) {
      await updateSale(editingSale.id, input)
      return
    }
    await createSale(input)
  }

  async function handleDelete(sale: SaleWithPaymentStatus) {
    const confirmed = window.confirm(
      `Delete sale of "${sale.productNameSnapshot}" on ${sale.saleDate.slice(0, 10)}? This cannot be undone.`,
    )
    if (!confirmed) return

    try {
      setActionError(null)
      await deleteSale(sale.id)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete sale.',
      )
    }
  }

  const totalCount = sales.length
  const showingCount = filteredSales.length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales"
        description="Record orders with frozen product snapshots so historical numbers stay accurate."
        actions={
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            New Sale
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

      <Card>
        <CardHeader className="gap-4">
          <div>
            <CardTitle>Sales ledger</CardTitle>
            <CardDescription>
              {loading
                ? 'Loading sales...'
                : `Showing ${showingCount} of ${totalCount} sales`}
            </CardDescription>
          </div>

          <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-5">
            <div className="relative xl:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by product or customer..."
                className="pl-9"
              />
            </div>

            <Input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              aria-label="Filter from date"
            />

            <Input
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
              aria-label="Filter to date"
            />

            <Select
              value={paymentFilter}
              onChange={(event) =>
                setPaymentFilter(event.target.value as PaymentFilter)
              }
              aria-label="Filter by payment status"
            >
              <option value="all">All payment statuses</option>
              <option value="Pending">Pending</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Paid">Paid</option>
            </Select>
          </div>

          <div className="max-w-xs">
            <Select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOption)}
              aria-label="Sort sales"
            >
              <option value="date-desc">Newest first</option>
              <option value="date-asc">Oldest first</option>
              <option value="revenue-desc">Revenue: high to low</option>
              <option value="revenue-asc">Revenue: low to high</option>
            </Select>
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
              icon={ShoppingCart}
              title="No sales yet"
              description="Create your first sale from an existing product. Payment status starts as Pending until payments are recorded later."
              action={
                <Button onClick={openCreateDialog} disabled={products.length === 0}>
                  <Plus className="h-4 w-4" />
                  New Sale
                </Button>
              }
            />
          ) : showingCount === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching sales"
              description="Try a different search, date range, or payment status filter."
            />
          ) : (
            <SalesTable
              sales={filteredSales}
              onEdit={openEditDialog}
              onDelete={handleDelete}
            />
          )}
        </CardContent>
      </Card>

      <SaleFormDialog
        open={dialogOpen}
        sale={editingSale}
        products={products}
        onOpenChange={handleDialogOpenChange}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
