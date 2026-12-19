import { db } from '@/db/database'
import { toUserFacingError } from '@/db/errors'
import { ValidationError, validatePaymentInput } from '@/db/validation'
import { createId } from '@/lib/utils'
import type { Payment, PaymentInput } from '@/types'
import { roundMoney } from '@/utils/finance'

async function getOutstandingForSale(
  saleId: string,
  excludePaymentId?: string,
): Promise<{ saleTotal: number; outstanding: number }> {
  const sale = await db.sales.get(saleId)
  if (!sale) {
    throw new Error('Related sale was not found.')
  }

  const payments = await db.payments.where('saleId').equals(saleId).toArray()
  const collected = roundMoney(
    payments
      .filter((payment) => payment.id !== excludePaymentId)
      .reduce((sum, payment) => sum + payment.amount, 0),
  )

  return {
    saleTotal: sale.totalRevenue,
    outstanding: roundMoney(Math.max(sale.totalRevenue - collected, 0)),
  }
}

async function assertPaymentWithinOutstanding(
  saleId: string,
  amount: number,
  excludePaymentId?: string,
): Promise<void> {
  const { outstanding } = await getOutstandingForSale(saleId, excludePaymentId)

  if (amount > outstanding + 0.001) {
    throw new ValidationError(
      `Payment amount exceeds the outstanding balance of ${outstanding.toFixed(2)} TRY.`,
    )
  }
}

export async function getAllPayments(): Promise<Payment[]> {
  try {
    return await db.payments.orderBy('paymentDate').reverse().toArray()
  } catch (error) {
    throw toUserFacingError(error, 'Failed to load payments')
  }
}

export async function getPaymentsBySaleId(saleId: string): Promise<Payment[]> {
  try {
    return await db.payments.where('saleId').equals(saleId).toArray()
  } catch (error) {
    throw toUserFacingError(error, 'Failed to load sale payments')
  }
}

export async function createPayment(input: PaymentInput): Promise<Payment> {
  try {
    const validated = validatePaymentInput(input)
    await assertPaymentWithinOutstanding(validated.saleId, validated.amount)

    const payment: Payment = {
      id: createId(),
      ...validated,
    }

    await db.payments.add(payment)
    return payment
  } catch (error) {
    throw toUserFacingError(error, 'Failed to create payment')
  }
}

export async function updatePayment(
  id: string,
  input: PaymentInput,
): Promise<Payment> {
  try {
    const existing = await db.payments.get(id)
    if (!existing) {
      throw new Error('Payment not found.')
    }

    const validated = validatePaymentInput(input)
    await assertPaymentWithinOutstanding(
      validated.saleId,
      validated.amount,
      id,
    )

    const payment: Payment = {
      ...existing,
      ...validated,
    }

    await db.payments.put(payment)
    return payment
  } catch (error) {
    throw toUserFacingError(error, 'Failed to update payment')
  }
}

export async function deletePayment(id: string): Promise<void> {
  try {
    await db.payments.delete(id)
  } catch (error) {
    throw toUserFacingError(error, 'Failed to delete payment')
  }
}

export async function getSaleOutstanding(
  saleId: string,
  excludePaymentId?: string,
): Promise<number> {
  try {
    const { outstanding } = await getOutstandingForSale(
      saleId,
      excludePaymentId,
    )
    return outstanding
  } catch (error) {
    throw toUserFacingError(error, 'Failed to calculate outstanding balance')
  }
}
