import { CreditCard, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { PaymentDetailsDialog } from '@/components/payments/PaymentDetailsDialog'
import { PaymentFormDialog } from '@/components/payments/PaymentFormDialog'
import { PaymentSummaryCards } from '@/components/payments/PaymentSummaryCards'
import { PaymentsTable } from '@/components/payments/PaymentsTable'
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
import {
  createPayment,
  deletePayment,
  updatePayment,
} from '@/db/services/payments'
import { useLiveQuery } from '@/hooks/useLiveQuery'
import {
  PAYMENT_METHODS,
  type Payment,
  type PaymentInput,
  type PaymentMethod,
  type PaymentStatus,
  type PaymentWithSaleContext,
} from '@/types'
import {
  calculateFinancialSummary,
  countPaymentStatuses,
  enrichSaleWithPayments,
} from '@/utils/finance'

type StatusFilter = 'all' | PaymentStatus
type MethodFilter = 'all' | PaymentMethod

export function PaymentsPage() {
  const { data, loading, error } = useLiveQuery(async () => {
    const [sales, payments, expenses] = await Promise.all([
      db.sales.orderBy('saleDate').reverse().toArray(),
      db.payments.orderBy('paymentDate').reverse().toArray(),
      db.expenses.toArray(),
    ])

    const enrichedSales = sales.map((sale) =>
      enrichSaleWithPayments(sale, payments),
    )
    const salesById = new Map(enrichedSales.map((sale) => [sale.id, sale]))
    const summary = calculateFinancialSummary(sales, payments, expenses)
    const statusCounts = countPaymentStatuses(enrichedSales)

    const enrichedPayments: PaymentWithSaleContext[] = payments.map(
      (payment) => {
        const sale = salesById.get(payment.saleId)
        return {
          ...payment,
          productNameSnapshot: sale?.productNameSnapshot ?? 'Unknown product',
          customerName: sale?.customerName,
          saleTotal: sale?.totalRevenue ?? 0,
          saleCollectedAmount: sale?.collectedAmount ?? 0,
          remainingBalance: sale?.outstandingAmount ?? 0,
          paymentStatus: sale?.paymentStatus ?? 'Pending',
        }
      },
    )

    return {
      sales: enrichedSales,
      payments: enrichedPayments,
      summary,
      statusCounts,
    }
  }, [])

  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [methodFilter, setMethodFilter] = useState<MethodFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null)
  const [viewingPayment, setViewingPayment] =
    useState<PaymentWithSaleContext | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const payments = data?.payments ?? []
  const sales = data?.sales ?? []

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase()

    return payments.filter((payment) => {
      const matchesSearch =
        !query ||
        payment.productNameSnapshot.toLowerCase().includes(query) ||
        (payment.customerName?.toLowerCase().includes(query) ?? false)

      const paymentDay = payment.paymentDate.slice(0, 10)
      const matchesFrom = !dateFrom || paymentDay >= dateFrom
      const matchesTo = !dateTo || paymentDay <= dateTo
      const matchesMethod =
        methodFilter === 'all' || payment.paymentMethod === methodFilter
      const matchesStatus =
        statusFilter === 'all' || payment.paymentStatus === statusFilter

      return (
        matchesSearch &&
        matchesFrom &&
        matchesTo &&
        matchesMethod &&
        matchesStatus
      )
    })
  }, [payments, search, dateFrom, dateTo, methodFilter, statusFilter])

  function openCreateDialog() {
    setEditingPayment(null)
    setActionError(null)
    setFormOpen(true)
  }

  function openEditDialog(payment: PaymentWithSaleContext) {
    setEditingPayment(payment)
    setActionError(null)
    setFormOpen(true)
  }

  function openViewDialog(payment: PaymentWithSaleContext) {
    setViewingPayment(payment)
    setDetailsOpen(true)
  }

  function handleFormOpenChange(open: boolean) {
    setFormOpen(open)
    if (!open) {
      setEditingPayment(null)
    }
  }

  async function handleSubmit(input: PaymentInput) {
    setActionError(null)
    if (editingPayment) {
      await updatePayment(editingPayment.id, input)
      return
    }
    await createPayment(input)
  }

  async function handleDelete(payment: PaymentWithSaleContext) {
    const confirmed = window.confirm(
      `Delete payment of ${payment.amount.toFixed(2)} TRY for "${payment.productNameSnapshot}"? This cannot be undone.`,
    )
    if (!confirmed) return

    try {
      setActionError(null)
      await deletePayment(payment.id)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete payment.',
      )
    }
  }

  const totalCount = payments.length
  const showingCount = filteredPayments.length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Record collections against sales. Outstanding balances stay separate from total revenue."
        actions={
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            Add Payment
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

      <PaymentSummaryCards
        totalRevenue={data?.summary.totalRevenue ?? 0}
        totalCollected={data?.summary.totalCollected ?? 0}
        totalOutstanding={data?.summary.outstandingPayments ?? 0}
        pendingSales={data?.statusCounts.Pending ?? 0}
        partiallyPaidSales={data?.statusCounts['Partially Paid'] ?? 0}
        loading={loading}
      />

      <Card>
        <CardHeader className="gap-4">
          <div>
            <CardTitle>Payment history</CardTitle>
            <CardDescription>
              {loading
                ? 'Loading payments...'
                : `Showing ${showingCount} of ${totalCount} payment records`}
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
              value={methodFilter}
              onChange={(event) =>
                setMethodFilter(event.target.value as MethodFilter)
              }
              aria-label="Filter by payment method"
            >
              <option value="all">All methods</option>
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </Select>
          </div>

          <div className="max-w-xs">
            <Select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              aria-label="Filter by payment status"
            >
              <option value="all">All sale statuses</option>
              <option value="Pending">Pending</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Paid">Paid</option>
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
              icon={CreditCard}
              title="No payments recorded"
              description="Add a payment against an existing sale. Until then, unpaid sales remain Pending and are not counted as collected cash."
              action={
                <Button onClick={openCreateDialog} disabled={sales.length === 0}>
                  <Plus className="h-4 w-4" />
                  Add Payment
                </Button>
              }
            />
          ) : showingCount === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching payments"
              description="Try a different search, date range, method, or status filter."
            />
          ) : (
            <PaymentsTable
              payments={filteredPayments}
              onView={openViewDialog}
              onEdit={openEditDialog}
              onDelete={handleDelete}
            />
          )}
        </CardContent>
      </Card>

      <PaymentFormDialog
        open={formOpen}
        payment={editingPayment}
        sales={sales}
        onOpenChange={handleFormOpenChange}
        onSubmit={handleSubmit}
      />

      <PaymentDetailsDialog
        open={detailsOpen}
        payment={viewingPayment}
        onOpenChange={setDetailsOpen}
        onEdit={(payment) => {
          setDetailsOpen(false)
          openEditDialog(payment)
        }}
      />
    </div>
  )
}
