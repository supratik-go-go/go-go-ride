// Request-body validation with zod, reporting errors in the API's shape:
// 400 { message: "Validation failed", code: "BAD_REQUEST", details: [{ field, message }] }
import { z } from 'zod'
import { ApiError } from '../utils/errors.js'

export { z }

/** Validate `data` against `schema`; returns the parsed value or throws 400. */
export function parse(schema, data) {
  const result = schema.safeParse(data ?? {})
  if (result.success) return result.data
  const details = result.error.issues.map((issue) => ({
    field: issue.path.length ? issue.path.join('.') : 'body',
    message: issue.message,
  }))
  throw ApiError.badRequest('Validation failed', details)
}

/** Body helper for route handlers: body(req, schema). */
export const body = (req, schema) => parse(schema, req.body)

// ---------------------------------------------------------------- building blocks

const PHONE_RE = /^(\+91)?[6-9]\d{9}$/

/** Accepts +91 / spaces / dashes, yields 10 digits. */
export const phone = z.preprocess(
  (v) => (typeof v === 'string' ? v.replace(/[\s-]/g, '') : v),
  z
    .string({ error: 'Enter a valid 10-digit mobile number' })
    .regex(PHONE_RE, 'Enter a valid 10-digit mobile number')
    .transform((v) => (v.startsWith('+91') ? v.slice(3) : v)),
)

/** Trimmed string. */
export const str = (min = 0, max = 10000) =>
  z.preprocess((v) => (typeof v === 'string' ? v.trim() : v), z.string().min(min, min === 1 ? 'Field required' : `String should have at least ${min} characters`).max(max, `String should have at most ${max} characters`))

export const name = str(2, 80)
// Python trims every body string (passwords included), so hashes saved by the old
// backend were made from trimmed passwords: trim here too.
export const password = z.preprocess(
  (v) => (typeof v === 'string' ? v.trim() : v),
  z.string().min(6, 'String should have at least 6 characters').max(72, 'String should have at most 72 characters'),
)
export const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm (24-hour), e.g. 07:30')
export const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
export const EMAIL_MAX = 190 // the column's length
export const email = z.preprocess(
  (v) => (typeof v === 'string' ? (v.trim() === '' ? null : v.trim()) : v),
  z.string().max(EMAIL_MAX, 'Enter a valid email address').email('Enter a valid email address').nullable(),
)

/** Optional + nullable shorthand. */
export const opt = (schema) => schema.nullish()

export const oneOf = (values) => z.enum(values, { error: `Input should be ${values.map((v) => `'${v}'`).join(', ')}` })
