// Saving an edit: only what the client sent, and only what is different.

import { update } from '../db.js'

/** UPDATE only the columns whose value changes; updatedAt moves only then. Returns true when written. */
export async function writeChanges(table, row, values) {
  const changed = Object.fromEntries(Object.entries(values).filter(([k, v]) => row[k] !== v))
  if (!Object.keys(changed).length) return false
  await update(table, row.id, { ...changed, updatedAt: Date.now() })
  return true
}

export const provided = (body, keys) => Object.fromEntries(keys.filter((k) => body.$provided.has(k)).map((k) => [k, body[k]]))
