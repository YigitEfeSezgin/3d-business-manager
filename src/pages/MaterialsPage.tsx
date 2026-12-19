import { Boxes, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { MaterialFormDialog } from '@/components/materials/MaterialFormDialog'
import { MaterialSummaryCards } from '@/components/materials/MaterialSummaryCards'
import { MaterialsTable } from '@/components/materials/MaterialsTable'
import { StockHistoryDialog } from '@/components/materials/StockHistoryDialog'
import { StockMovementDialog } from '@/components/materials/StockMovementDialog'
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
  applyStockMovement,
  createMaterial,
  deleteMaterial,
  getAllMaterials,
  getStockMovements,
  updateMaterial,
} from '@/db/services/materials'
import { useLiveQuery } from '@/hooks/useLiveQuery'
import {
  MATERIAL_TYPES,
  STOCK_STATUSES,
  type Material,
  type MaterialInput,
  type MaterialType,
  type StockStatus,
} from '@/types'
import { roundMoney } from '@/utils/finance'
import {
  calculateStockValue,
  getMaterialMetrics,
  getStockStatus,
} from '@/utils/materials'

export function MaterialsPage() {
  const { data: materials, loading, error } = useLiveQuery(
    () => getAllMaterials(),
    [],
  )

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | MaterialType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | StockStatus>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null)
  const [stockMaterial, setStockMaterial] = useState<Material | null>(null)
  const [historyMaterial, setHistoryMaterial] = useState<Material | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const { data: historyMovements, loading: historyLoading } = useLiveQuery(
    async () => {
      if (!historyMaterial) return []
      return getStockMovements(historyMaterial.id)
    },
    [historyMaterial?.id],
  )

  const filteredMaterials = useMemo(() => {
    const list = materials ?? []
    const query = search.trim().toLowerCase()

    return list.filter((material) => {
      const metrics = getMaterialMetrics(material)
      const matchesSearch =
        !query ||
        material.name.toLowerCase().includes(query) ||
        material.brand.toLowerCase().includes(query) ||
        material.color.toLowerCase().includes(query)
      const matchesType =
        typeFilter === 'all' || material.materialType === typeFilter
      const matchesStatus =
        statusFilter === 'all' || metrics.stockStatus === statusFilter
      return matchesSearch && matchesType && matchesStatus
    })
  }, [materials, search, typeFilter, statusFilter])

  const summary = useMemo(() => {
    const list = materials ?? []
    const totalStockWeight = roundMoney(
      list.reduce((sum, material) => sum + material.remainingWeightGrams, 0),
    )
    const totalStockValue = roundMoney(
      list.reduce(
        (sum, material) =>
          sum +
          calculateStockValue(
            material.remainingWeightGrams,
            material.purchasePrice,
          ),
        0,
      ),
    )
    const lowStockCount = list.filter((material) => {
      const status = getStockStatus(
        material.remainingWeightGrams,
        material.minStockGrams,
      )
      return status === 'Low Stock' || status === 'Out of Stock'
    }).length

    return {
      totalMaterials: list.length,
      totalStockWeight,
      totalStockValue,
      lowStockCount,
    }
  }, [materials])

  function openCreateDialog() {
    setEditingMaterial(null)
    setActionError(null)
    setSuccessMessage(null)
    setDialogOpen(true)
  }

  function openEditDialog(material: Material) {
    setEditingMaterial(material)
    setActionError(null)
    setSuccessMessage(null)
    setDialogOpen(true)
  }

  async function handleSubmit(input: MaterialInput) {
    setActionError(null)
    if (editingMaterial) {
      await updateMaterial(editingMaterial.id, input)
      setSuccessMessage('Material updated.')
      return
    }
    await createMaterial(input)
    setSuccessMessage('Material created.')
  }

  async function handleDelete(material: Material) {
    const confirmed = window.confirm(
      `Delete "${material.name}" and its stock movement history? This cannot be undone.`,
    )
    if (!confirmed) return

    try {
      setActionError(null)
      await deleteMaterial(material.id)
      setSuccessMessage('Material deleted.')
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete material.',
      )
    }
  }

  async function handleStockSubmit(input: {
    type: 'purchase' | 'reduction' | 'correction'
    quantityGrams: number
    absoluteStockGrams?: number
    date: string
    notes?: string
  }) {
    if (!stockMaterial) return
    setActionError(null)
    await applyStockMovement({
      materialId: stockMaterial.id,
      ...input,
    })
    setSuccessMessage('Stock movement recorded.')
  }

  const totalCount = materials?.length ?? 0
  const showingCount = filteredMaterials.length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Materials"
        description="Track filament inventory, purchase prices, and stock movements without automatic sales deduction."
        actions={
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            Add Material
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

      <MaterialSummaryCards
        totalMaterials={summary.totalMaterials}
        totalStockWeight={summary.totalStockWeight}
        totalStockValue={summary.totalStockValue}
        lowStockCount={summary.lowStockCount}
        loading={loading}
      />

      <Card>
        <CardHeader className="gap-4">
          <div>
            <CardTitle>Material inventory</CardTitle>
            <CardDescription>
              {loading
                ? 'Loading materials...'
                : `Showing ${showingCount} of ${totalCount} materials`}
            </CardDescription>
          </div>

          <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, brand, or color..."
                className="pl-9"
              />
            </div>

            <Select
              value={typeFilter}
              onChange={(event) =>
                setTypeFilter(event.target.value as 'all' | MaterialType)
              }
              aria-label="Filter by material type"
            >
              <option value="all">All types</option>
              {MATERIAL_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </Select>

            <Select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as 'all' | StockStatus)
              }
              aria-label="Filter by stock status"
            >
              <option value="all">All stock statuses</option>
              {STOCK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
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
              icon={Boxes}
              title="No materials yet"
              description="Add filament spools with stock quantity, brand, color, and purchase price."
              action={
                <Button onClick={openCreateDialog}>
                  <Plus className="h-4 w-4" />
                  Add Material
                </Button>
              }
            />
          ) : showingCount === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching materials"
              description="Try a different search term or filter."
            />
          ) : (
            <MaterialsTable
              materials={filteredMaterials}
              onEdit={openEditDialog}
              onDelete={handleDelete}
              onStock={(material) => {
                setStockMaterial(material)
                setActionError(null)
              }}
              onHistory={(material) => {
                setHistoryMaterial(material)
              }}
            />
          )}
        </CardContent>
      </Card>

      <MaterialFormDialog
        open={dialogOpen}
        material={editingMaterial}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditingMaterial(null)
        }}
        onSubmit={handleSubmit}
      />

      <StockMovementDialog
        open={Boolean(stockMaterial)}
        material={stockMaterial}
        onOpenChange={(open) => {
          if (!open) setStockMaterial(null)
        }}
        onSubmit={handleStockSubmit}
      />

      <StockHistoryDialog
        open={Boolean(historyMaterial)}
        material={historyMaterial}
        movements={historyMovements ?? []}
        loading={historyLoading}
        onOpenChange={(open) => {
          if (!open) setHistoryMaterial(null)
        }}
      />
    </div>
  )
}
