// The admin audit trail: who did what.
import { insert } from '../db.js'
import { newId } from '../utils/ids.js'

/** Feeds the admin dashboard's "Recent Activities" list. Never breaks the request. */
export async function logActivity({ actorId = null, action, message, entityType = null, entityId = null }) {
  try {
    await insert('activity_log', { id: newId(), doneBy: actorId, action, itemType: entityType, itemId: entityId, message, createdAt: Date.now() })
  } catch (err) {
    console.error('[activity] failed to log', action, err.message)
  }
}
