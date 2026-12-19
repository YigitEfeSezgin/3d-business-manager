import {
  Database,
  DatabaseBackup,
  Eraser,
  Info,
  Sparkles,
  Upload,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  downloadBackup,
  exportBackup,
  importBackup,
  summarizeBackup,
  validateBackupPayload,
  type BackupPayload,
  type ImportMode,
} from '@/db/backup'
import { clearAllData, clearDemoData, db } from '@/db/database'
import { countDemoRecords, seedDemoData } from '@/db/demo-data'
import { useLiveQuery } from '@/hooks/useLiveQuery'
import { formatDateTime } from '@/lib/format'
import { APP_VERSION, DB_SCHEMA_VERSION } from '@/types'

export function SettingsPage() {
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [importPreview, setImportPreview] = useState<BackupPayload | null>(null)
  const [importMode, setImportMode] = useState<ImportMode>('merge')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { data: storageInfo } = useLiveQuery(async () => {
    const [
      products,
      sales,
      payments,
      expenses,
      materials,
      stockMovements,
      demoCount,
    ] = await Promise.all([
      db.products.count(),
      db.sales.count(),
      db.payments.count(),
      db.expenses.count(),
      db.materials.count(),
      db.stockMovements.count(),
      countDemoRecords(),
    ])

    return {
      products,
      sales,
      payments,
      expenses,
      materials,
      stockMovements,
      demoCount,
      total:
        products +
        sales +
        payments +
        expenses +
        materials +
        stockMovements,
    }
  }, [])

  const previewSummary = useMemo(
    () => (importPreview ? summarizeBackup(importPreview) : null),
    [importPreview],
  )

  function clearFeedback() {
    setMessage(null)
    setError(null)
  }

  async function handleExport() {
    setBusy(true)
    clearFeedback()
    try {
      const payload = await exportBackup()
      downloadBackup(payload)
      setMessage(
        `Backup downloaded (${summarizeBackup(payload).products} products, ${summarizeBackup(payload).sales} sales).`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export backup.')
    } finally {
      setBusy(false)
    }
  }

  async function handleFileSelected(file: File | null) {
    if (!file) return
    clearFeedback()
    setImportPreview(null)

    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as unknown
      const validated = validateBackupPayload(parsed)
      setImportPreview(validated)
      setMessage('Backup file validated. Review the preview and confirm import.')
    } catch (err) {
      setImportPreview(null)
      setError(
        err instanceof Error
          ? err.message
          : 'Invalid backup file. Import was not started.',
      )
    }
  }

  async function handleConfirmImport() {
    if (!importPreview) return

    const modeLabel =
      importMode === 'replace'
        ? 'REPLACE all existing data with this backup'
        : 'MERGE this backup into existing data (skip duplicate IDs)'

    const confirmed = window.confirm(
      `Confirm import?\n\nMode: ${modeLabel}\n\nThis cannot be undone without a prior backup.`,
    )
    if (!confirmed) return

    setBusy(true)
    clearFeedback()
    try {
      await importBackup(importPreview, importMode)
      setImportPreview(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setMessage(
        importMode === 'replace'
          ? 'Backup imported. Existing data was replaced.'
          : 'Backup merged. Existing records with matching IDs were kept.',
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Import failed. Existing data was left unchanged.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleSeedDemo() {
    const confirmed = window.confirm(
      'Load demo data?\n\nDemo records are tagged with isDemo and added alongside your existing records. They will not overwrite real data.',
    )
    if (!confirmed) return

    setBusy(true)
    clearFeedback()
    try {
      const result = await seedDemoData()
      setMessage(
        `Demo data loaded (${result.created} records). Use Clear Demo Data to remove only tagged demo records.`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load demo data.')
    } finally {
      setBusy(false)
    }
  }

  async function handleClearDemo() {
    const confirmed = window.confirm(
      'Clear demo data?\n\nOnly records marked isDemo=true will be deleted. Real user records are kept.\n\nNote: Demo data loaded before this update (without isDemo) cannot be identified safely and will not be removed.',
    )
    if (!confirmed) return

    setBusy(true)
    clearFeedback()
    try {
      const removed = await clearDemoData()
      setMessage(
        removed === 0
          ? 'No tagged demo records found. Older unmarked demo data (if any) was left untouched.'
          : `Removed ${removed} demo records. Real records were preserved.`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear demo data.')
    } finally {
      setBusy(false)
    }
  }

  async function handleClearAll() {
    const confirmed = window.confirm(
      'Delete ALL local data?\n\nThis permanently removes every product, sale, payment, expense, material, and stock movement in this browser.\n\nType confirmation will be requested next.',
    )
    if (!confirmed) return

    const phrase = window.prompt(
      'Type DELETE ALL to permanently clear the local database:',
    )
    if (phrase !== 'DELETE ALL') {
      setError('Clear cancelled. Confirmation phrase did not match.')
      return
    }

    setBusy(true)
    clearFeedback()
    try {
      await clearAllData()
      setImportPreview(null)
      setMessage('All local database records were cleared.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear database.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Application information, local backup/restore, and demo data tools for this browser."
      />

      {message ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Info className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Application information</CardTitle>
                <CardDescription>
                  Local-first 3D Business Manager — no cloud sync.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p>
              Version:{' '}
              <span className="font-semibold text-slate-900">{APP_VERSION}</span>
            </p>
            <p>
              Database schema:{' '}
              <span className="font-semibold text-slate-900">
                v{DB_SCHEMA_VERSION}
              </span>
            </p>
            <p>
              Currency:{' '}
              <span className="font-semibold text-slate-900">TRY (₺)</span>
            </p>
            <p>
              Storage:{' '}
              <span className="font-semibold text-slate-900">
                IndexedDB via Dexie.js
              </span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Database className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Database storage</CardTitle>
                <CardDescription>
                  Record counts currently stored in this browser.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
            <p>Products: {storageInfo?.products ?? '—'}</p>
            <p>Sales: {storageInfo?.sales ?? '—'}</p>
            <p>Payments: {storageInfo?.payments ?? '—'}</p>
            <p>Expenses: {storageInfo?.expenses ?? '—'}</p>
            <p>Materials: {storageInfo?.materials ?? '—'}</p>
            <p>Stock movements: {storageInfo?.stockMovements ?? '—'}</p>
            <p className="sm:col-span-2">
              Tagged demo records:{' '}
              <span className="font-semibold text-slate-900">
                {storageInfo?.demoCount ?? '—'}
              </span>
            </p>
            <p className="sm:col-span-2">
              Total records:{' '}
              <span className="font-semibold text-slate-900">
                {storageInfo?.total ?? '—'}
              </span>
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <DatabaseBackup className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Backup & restore</CardTitle>
                <CardDescription>
                  Export all data as JSON, or import a previous backup with
                  replace or merge modes.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <Button onClick={handleExport} disabled={busy}>
                <DatabaseBackup className="h-4 w-4" />
                Export JSON backup
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                Choose backup file
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(event) =>
                  handleFileSelected(event.target.files?.[0] ?? null)
                }
              />
            </div>

            {previewSummary ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">
                  Import preview
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Exported {formatDateTime(previewSummary.exportedAt)} · schema
                  v{previewSummary.schemaVersion} · app{' '}
                  {previewSummary.appVersion}
                </p>
                <ul className="mt-3 grid gap-1 text-sm text-slate-600 sm:grid-cols-3">
                  <li>Products: {previewSummary.products}</li>
                  <li>Sales: {previewSummary.sales}</li>
                  <li>Payments: {previewSummary.payments}</li>
                  <li>Expenses: {previewSummary.expenses}</li>
                  <li>Materials: {previewSummary.materials}</li>
                  <li>Stock movements: {previewSummary.stockMovements}</li>
                </ul>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="text-sm text-slate-700" htmlFor="import-mode">
                    Import mode
                  </label>
                  <select
                    id="import-mode"
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                    value={importMode}
                    onChange={(event) =>
                      setImportMode(event.target.value as ImportMode)
                    }
                  >
                    <option value="merge">
                      Merge (skip duplicate IDs)
                    </option>
                    <option value="replace">
                      Replace existing data
                    </option>
                  </select>
                  <Button
                    onClick={handleConfirmImport}
                    disabled={busy}
                    className="sm:ml-auto"
                  >
                    Confirm import
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => {
                      setImportPreview(null)
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Demo data management</CardTitle>
                <CardDescription>
                  Demo records are tagged with isDemo. Clearing demo data never
                  deletes unmarked real records.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-600">
              Tagged demo records right now:{' '}
              <span className="font-semibold text-slate-900">
                {storageInfo?.demoCount ?? 0}
              </span>
            </p>
            <div className="flex flex-wrap gap-3">
              <Button onClick={handleSeedDemo} disabled={busy}>
                Load demo data
              </Button>
              <Button
                variant="outline"
                onClick={handleClearDemo}
                disabled={busy}
              >
                Clear demo data
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              If you loaded demo data before this update, those older records
              may lack isDemo and cannot be auto-cleared safely. Export a backup,
              clear all data if needed, then re-import only real records — or
              delete those rows manually.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                <Eraser className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Clear local data</CardTitle>
                <CardDescription>
                  Permanently deletes every IndexedDB record for this app in the
                  current browser.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Button variant="danger" onClick={handleClearAll} disabled={busy}>
              Clear all local data
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
