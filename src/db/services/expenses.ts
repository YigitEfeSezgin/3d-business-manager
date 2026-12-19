import { db } from '@/db/database'
import { toUserFacingError } from '@/db/errors'
import { validateExpenseInput } from '@/db/validation'
import { createId } from '@/lib/utils'
import type { Expense, ExpenseInput } from '@/types'

export async function getAllExpenses(): Promise<Expense[]> {
  try {
    return await db.expenses.orderBy('date').reverse().toArray()
  } catch (error) {
    throw toUserFacingError(error, 'Failed to load expenses')
  }
}

export async function createExpense(
  input: ExpenseInput,
  options?: { isDemo?: boolean },
): Promise<Expense> {
  try {
    const validated = validateExpenseInput(input)
    const expense: Expense = {
      id: createId(),
      ...validated,
      isDemo: options?.isDemo,
    }
    await db.expenses.add(expense)
    return expense
  } catch (error) {
    throw toUserFacingError(error, 'Failed to create expense')
  }
}

export async function updateExpense(
  id: string,
  input: ExpenseInput,
): Promise<Expense> {
  try {
    const existing = await db.expenses.get(id)
    if (!existing) {
      throw new Error('Expense not found.')
    }

    const validated = validateExpenseInput(input)
    const expense: Expense = {
      ...existing,
      ...validated,
      isDemo: existing.isDemo,
    }
    await db.expenses.put(expense)
    return expense
  } catch (error) {
    throw toUserFacingError(error, 'Failed to update expense')
  }
}

export async function deleteExpense(id: string): Promise<void> {
  try {
    await db.expenses.delete(id)
  } catch (error) {
    throw toUserFacingError(error, 'Failed to delete expense')
  }
}
