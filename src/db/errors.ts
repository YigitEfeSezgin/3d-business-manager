import { ValidationError } from '@/db/validation'

export class DatabaseError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'DatabaseError'
  }
}

export function toUserFacingError(error: unknown, fallback: string): Error {
  if (error instanceof ValidationError || error instanceof DatabaseError) {
    return error
  }

  if (error instanceof Error && error.message) {
    return new DatabaseError(`${fallback}: ${error.message}`, { cause: error })
  }

  return new DatabaseError(fallback, { cause: error })
}
