import { Package, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ProductFormDialog } from '@/components/products/ProductFormDialog'
import { ProductsTable } from '@/components/products/ProductsTable'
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
  createProduct,
  deleteProduct,
  getAllProducts,
  updateProduct,
} from '@/db/services/products'
import { useLiveQuery } from '@/hooks/useLiveQuery'
import {
  MATERIAL_TYPES,
  type MaterialType,
  type Product,
  type ProductInput,
} from '@/types'

type SortOption = 'name-asc' | 'price-asc' | 'price-desc' | 'created-desc' | 'created-asc'

export function ProductsPage() {
  const { data: products, loading, error } = useLiveQuery(
    () => getAllProducts(),
    [],
  )

  const [search, setSearch] = useState('')
  const [materialFilter, setMaterialFilter] = useState<'all' | MaterialType>(
    'all',
  )
  const [sortBy, setSortBy] = useState<SortOption>('created-desc')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const filteredProducts = useMemo(() => {
    const list = products ?? []
    const query = search.trim().toLowerCase()

    const filtered = list.filter((product) => {
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        (product.description?.toLowerCase().includes(query) ?? false)
      const matchesMaterial =
        materialFilter === 'all' || product.materialType === materialFilter
      return matchesSearch && matchesMaterial
    })

    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name)
        case 'price-asc':
          return a.unitSellingPrice - b.unitSellingPrice
        case 'price-desc':
          return b.unitSellingPrice - a.unitSellingPrice
        case 'created-asc':
          return a.createdAt.localeCompare(b.createdAt)
        case 'created-desc':
        default:
          return b.createdAt.localeCompare(a.createdAt)
      }
    })

    return sorted
  }, [products, search, materialFilter, sortBy])

  function openCreateDialog() {
    setEditingProduct(null)
    setActionError(null)
    setDialogOpen(true)
  }

  function openEditDialog(product: Product) {
    setEditingProduct(product)
    setActionError(null)
    setDialogOpen(true)
  }

  function handleDialogOpenChange(open: boolean) {
    setDialogOpen(open)
    if (!open) {
      setEditingProduct(null)
    }
  }

  async function handleSubmit(input: ProductInput) {
    setActionError(null)
    if (editingProduct) {
      await updateProduct(editingProduct.id, input)
      return
    }
    await createProduct(input)
  }

  async function handleDelete(product: Product) {
    const confirmed = window.confirm(
      `Delete "${product.name}"? This cannot be undone.`,
    )
    if (!confirmed) return

    try {
      setActionError(null)
      await deleteProduct(product.id)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete product.',
      )
    }
  }

  const totalCount = products?.length ?? 0
  const showingCount = filteredProducts.length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Manage your 3D printing catalog with manual unit costs and selling prices."
        actions={
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            Add Product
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
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle>Product catalog</CardTitle>
              <CardDescription>
                {loading
                  ? 'Loading products...'
                  : `Showing ${showingCount} of ${totalCount} products`}
              </CardDescription>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by product name..."
                className="pl-9"
              />
            </div>

            <Select
              value={materialFilter}
              onChange={(event) =>
                setMaterialFilter(event.target.value as 'all' | MaterialType)
              }
              aria-label="Filter by material"
            >
              <option value="all">All materials</option>
              {MATERIAL_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </Select>

            <Select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOption)}
              aria-label="Sort products"
            >
              <option value="created-desc">Newest first</option>
              <option value="created-asc">Oldest first</option>
              <option value="name-asc">Name A–Z</option>
              <option value="price-desc">Price: high to low</option>
              <option value="price-asc">Price: low to high</option>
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
              icon={Package}
              title="No products yet"
              description="Add your first printable product with its production cost and selling price."
              action={
                <Button onClick={openCreateDialog}>
                  <Plus className="h-4 w-4" />
                  Add Product
                </Button>
              }
            />
          ) : showingCount === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching products"
              description="Try a different search term or material filter."
            />
          ) : (
            <ProductsTable
              products={filteredProducts}
              onEdit={openEditDialog}
              onDelete={handleDelete}
            />
          )}
        </CardContent>
      </Card>

      <ProductFormDialog
        open={dialogOpen}
        product={editingProduct}
        onOpenChange={handleDialogOpenChange}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
