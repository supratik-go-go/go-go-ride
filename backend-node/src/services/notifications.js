// In-app notifications (the bell).
import { insert } from '../db.js'
import { newId } from '../utils/ids.js'

/**
 * Persist an in-app notification. userId null = broadcast to everyone.
 * Push/SMS delivery is pluggable: add it in dispatch() when FCM / an SMS gateway is wired.
 */
export async function notify({ userId = null, title, message, type = 'SYSTEM', link = null }) {
  const row = await insert('notifications', {
    id: newId(),
    userId,
    title,
    message,
    type,
    openScreen: link,
    isRead: 0,
    readAt: null,
    createdAt: Date.now(),
  })
  dispatch(row)
  return row
}

export async function notifyMany(userIds, { title, message, type = 'SYSTEM', link = null }) {
  for (const userId of userIds) await notify({ userId, title, message, type, link })
  return userIds.length
}

function dispatch(n) {
  console.log(`[notify:${n.id}] ${n.title} -> ${n.userId || 'broadcast'}`)
}
