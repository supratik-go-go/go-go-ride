// Request checks for the admin panel.
//
// The admin panel shows the API's validation messages, so these reproduce the
// FastAPI service's errors exactly: every failing field is reported (in field
// order), strings are trimmed first, and the wording is pydantic's.
import { ApiError } from '../utils/errors.js'

const fail = (details) => ApiError.badRequest('Validation failed', details)

/** "Input should be 'A', 'B' or 'C'" */
function enumMessage(values) {
  const q = values.map((v) => `'${v}'`)
  return `Input should be ${q.length > 1 ? `${q.slice(0, -1).join(', ')} or ${q[q.length - 1]}` : q[0]}`
}

const plural = (n) => (n === 1 ? '' : 's')
const PHONE_RE = /^(\+91)?[6-9]\d{9}$/

/**
 * Field specs: { name, type: 'str' | 'enum' | 'phone', required?, min?, max?, values? }.
 * Optional fields accept null. Returns only the keys the client sent (pydantic's exclude_unset).
 */
export function validateBody(req, fields) {
  const raw = req.body
  const empty = Number(req.headers['content-length'] || 0) === 0 && !req.headers['transfer-encoding']
  if (raw === undefined || empty) throw fail([{ field: 'body', message: 'Field required' }])
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw fail([{ field: 'body', message: 'Input should be a valid dictionary or object to extract fields from' }])
  }

  const out = {}
  const errors = []
  const err = (field, message) => errors.push({ field, message })
  for (const f of fields) {
    if (!Object.prototype.hasOwnProperty.call(raw, f.name)) {
      if (f.required) err(f.name, 'Field required')
      continue
    }
    const v = raw[f.name]
    if (v === null && !f.required) {
      out[f.name] = null
      continue
    }
    if (f.type === 'enum') {
      if (typeof v === 'string' && f.values.includes(v)) out[f.name] = v
      else err(f.name, enumMessage(f.values))
      continue
    }
    if (typeof v !== 'string') {
      err(f.name, 'Input should be a valid string')
      continue
    }
    if (f.type === 'phone') {
      const cleaned = v.replace(/[\s-]/g, '')
      if (PHONE_RE.test(cleaned)) out[f.name] = cleaned.startsWith('+91') ? cleaned.slice(3) : cleaned
      else err(f.name, 'Value error, Enter a valid 10-digit mobile number')
      continue
    }
    const s = v.trim()
    const len = [...s].length
    if (f.min !== undefined && len < f.min) err(f.name, `String should have at least ${f.min} character${plural(f.min)}`)
    else if (f.max !== undefined && len > f.max) err(f.name, `String should have at most ${f.max} character${plural(f.max)}`)
    else out[f.name] = s
  }
  if (errors.length) throw fail(errors)
  return out
}

const lastValue = (v) => (Array.isArray(v) ? v[v.length - 1] : v)

function intQuery(query, name, fallback, min, max, errors) {
  const v = lastValue(query[name])
  if (v === undefined) return fallback
  const s = String(v).trim()
  if (!/^[+-]?\d+(\.0*)?$/.test(s)) {
    errors.push({ field: name, message: 'Input should be a valid integer, unable to parse string as an integer' })
    return fallback
  }
  const n = parseInt(s, 10)
  if (min !== undefined && n < min) errors.push({ field: name, message: `Input should be greater than or equal to ${min}` })
  else if (max !== undefined && n > max) errors.push({ field: name, message: `Input should be less than or equal to ${max}` })
  return n
}

function enumQuery(query, name, values, errors) {
  const v = lastValue(query[name])
  if (v === undefined) return null
  if (!values.includes(v)) {
    errors.push({ field: name, message: enumMessage(values) })
    return null
  }
  return v
}

/**
 * ?page=&limit=&search=&order= plus the route's own enum filters, with every
 * error collected like FastAPI does (an empty value is a value, not a default).
 */
export function listQuery(query, enums = {}) {
  const errors = []
  const page = intQuery(query, 'page', 1, 1, undefined, errors)
  const limit = intQuery(query, 'limit', 20, 1, 100, errors)
  const rawSearch = lastValue(query.search)
  const search = typeof rawSearch === 'string' && rawSearch.trim() ? rawSearch.trim() : null
  enumQuery(query, 'order', ['asc', 'desc'], errors)
  const filters = {}
  for (const [name, values] of Object.entries(enums)) filters[name] = enumQuery(query, name, values, errors)
  if (errors.length) throw fail(errors)
  return { page, limit, search, skip: (page - 1) * limit, ...filters }
}
