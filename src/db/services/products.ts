import { db } from '@/db/database'
import { toUserFacingError } from '@/db/errors'
import { validateProductInput } from '@/db/validation'
import { createId, nowIso } from '@/lib/utils'
import type { Product, ProductInput } from '@/types'

export async function getAllProducts(): Promise<Product[]> {
  try {
    return await db.products.orderBy('updatedAt').reverse().toArray()
  } catch (error) {
    throw toUserFacingError(error, 'Failed to load products')
  }
}

export async function getProductById(id: string): Promise<Product | undefined> {
  try {
    return await db.products.get(id)
  } catch (error) {
    throw toUserFacingError(error, 'Failed to load product')
  }
}

export async function createProduct(input: ProductInput): Promise<Product> {
  try {
    const validated = validateProductInput(input)
    const timestamp = nowIso()
    const product: Product = {
      id: createId(),
      ...validated,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    await db.products.add(product)
    return product
  } catch (error) {
    throw toUserFacingError(error, 'Failed to create product')
  }
}

export async function updateProduct(
  id: string,
  input: ProductInput,
): Promise<Product> {
  try {
    const existing = await db.products.get(id)
    if (!existing) {
      throw new Error('Product not found.')
    }

    const validated = validateProductInput(input)
    const product: Product = {
      ...existing,
      ...validated,
      updatedAt: nowIso(),
    }
    await db.products.put(product)
    return product
  } catch (error) {
    throw toUserFacingError(error, 'Failed to update product')
  }
}

export async function deleteProduct(id: string): Promise<void> {
  try {
    await db.products.delete(id)
  } catch (error) {
    throw toUserFacingError(error, 'Failed to delete product')
  }
}
