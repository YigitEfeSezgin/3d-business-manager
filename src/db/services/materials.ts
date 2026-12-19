import { db } from '@/db/database'
import { toUserFacingError } from '@/db/errors'
import {
  ValidationError,
  validateMaterialInput,
  validateStockMovementDraft,
} from '@/db/validation'
import { createId } from '@/lib/utils'
import type {
  Material,
  MaterialInput,
  StockMovement,
  StockMovementType,
} from '@/types'
import { roundMoney } from '@/utils/finance'

export async function getAllMaterials(): Promise<Material[]> {
  try {
    return await db.materials.orderBy('purchaseDate').reverse().toArray()
  } catch (error) {
    throw toUserFacingError(error, 'Failed to load materials')
  }
}

export async function getMaterialById(
  id: string,
): Promise<Material | undefined> {
  try {
    return await db.materials.get(id)
  } catch (error) {
    throw toUserFacingError(error, 'Failed to load material')
  }
}

export async function createMaterial(
  input: MaterialInput,
  options?: { isDemo?: boolean },
): Promise<Material> {
  try {
    const validated = validateMaterialInput(input)
    const material: Material = {
      id: createId(),
      ...validated,
      isDemo: options?.isDemo,
    }

    await db.transaction('rw', db.materials, db.stockMovements, async () => {
      await db.materials.add(material)
      if (material.remainingWeightGrams > 0) {
        await db.stockMovements.add({
          id: createId(),
          materialId: material.id,
          type: 'purchase',
          quantityGrams: material.remainingWeightGrams,
          previousStockGrams: 0,
          newStockGrams: material.remainingWeightGrams,
          date: material.purchaseDate,
          notes: 'Initial stock',
          isDemo: options?.isDemo,
        })
      }
    })

    return material
  } catch (error) {
    throw toUserFacingError(error, 'Failed to create material')
  }
}

export async function updateMaterial(
  id: string,
  input: MaterialInput,
): Promise<Material> {
  try {
    const existing = await db.materials.get(id)
    if (!existing) {
      throw new Error('Material not found.')
    }

    const validated = validateMaterialInput(input)
    const material: Material = {
      ...existing,
      ...validated,
      remainingWeightGrams: existing.remainingWeightGrams,
      isDemo: existing.isDemo,
    }
    await db.materials.put(material)
    return material
  } catch (error) {
    throw toUserFacingError(error, 'Failed to update material')
  }
}

export async function deleteMaterial(id: string): Promise<void> {
  try {
    await db.transaction('rw', db.materials, db.stockMovements, async () => {
      await db.stockMovements.where('materialId').equals(id).delete()
      await db.materials.delete(id)
    })
  } catch (error) {
    throw toUserFacingError(error, 'Failed to delete material')
  }
}

export async function getStockMovements(
  materialId?: string,
): Promise<StockMovement[]> {
  try {
    const rows = materialId
      ? await db.stockMovements.where('materialId').equals(materialId).toArray()
      : await db.stockMovements.toArray()

    return rows.sort((a, b) => b.date.localeCompare(a.date))
  } catch (error) {
    throw toUserFacingError(error, 'Failed to load stock movements')
  }
}

export async function applyStockMovement(input: {
  materialId: string
  type: StockMovementType
  quantityGrams: number
  date: string
  notes?: string
  absoluteStockGrams?: number
  isDemo?: boolean
}): Promise<{ material: Material; movement: StockMovement }> {
  try {
    const validated = validateStockMovementDraft(input)
    const material = await db.materials.get(validated.materialId)
    if (!material) {
      throw new Error('Material not found.')
    }

    const previous = material.remainingWeightGrams
    let next = previous

    if (validated.type === 'purchase') {
      next = roundMoney(previous + validated.quantityGrams)
    } else if (validated.type === 'reduction') {
      next = roundMoney(previous - validated.quantityGrams)
      if (next < 0) {
        throw new ValidationError('Stock cannot become negative.')
      }
    } else {
      next = validated.absoluteStockGrams ?? previous
      if (next < 0) {
        throw new ValidationError('Stock cannot become negative.')
      }
    }

    const quantityGrams =
      validated.type === 'correction'
        ? roundMoney(Math.abs(next - previous))
        : validated.quantityGrams

    const movement: StockMovement = {
      id: createId(),
      materialId: material.id,
      type: validated.type,
      quantityGrams,
      previousStockGrams: previous,
      newStockGrams: next,
      date: validated.date,
      notes: validated.notes,
      isDemo: input.isDemo ?? material.isDemo,
    }

    const updated: Material = {
      ...material,
      remainingWeightGrams: next,
    }

    await db.transaction('rw', db.materials, db.stockMovements, async () => {
      await db.materials.put(updated)
      await db.stockMovements.add(movement)
    })

    return { material: updated, movement }
  } catch (error) {
    throw toUserFacingError(error, 'Failed to apply stock movement')
  }
}
