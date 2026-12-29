// The bell: a person's notifications, and an admin's announcements.
import { Router } from 'express'
import { all, at, run, scalar, tx } from '../db.js'
import { requireAdmin, requireUser } from '../middleware/auth.js'
import { notificationOut } from '../serialize.js'
import { notify, notifyMany } from '../services/notifications.js'
import { meta, ok } from '../utils/http.js'
import { ENUMS } from '../validation/enums.js'
import { QueryReader, pyBody, pyEnum, pyOpt, pyStr, z } from '../validation/pyvalidate.js'

const router = Router()

/** Personal notifications plus broadcasts (userId NULL). */
const VISIBLE = '(user_id = ? OR user_id IS NULL)'

const unreadCount = async (userId) =>
  Number((await scalar(`SELECT count(id) AS c FROM notifications WHERE ${VISIBLE} AND is_read = 0`, userId)) || 0)

router.get('/notifications', requireUser, async (req, res) => {
  const q = new QueryReader(req.query)
  const page = q.page()
  const type = q.enum('type', ENUMS.notificationType)
  const unreadOnly = q.bool('unreadOnly', false)
  q.done()

  const where = [VISIBLE]
  const params = [req.user.id]
  if (type) {
    where.push('type = ?')
    params.push(type)
  }
  if (unreadOnly) where.push('is_read = 0')
  const clause = where.join(' AND ')

  const total = Number((await scalar(`SELECT count(id) AS c FROM notifications WHERE ${clause}`, ...params)) || 0)
  const unread = await unreadCount(req.user.id)
  const items = await all(
    // Same-moment notifications newest-id first, as the old SQLite index returned them.
    `SELECT * FROM notifications WHERE ${clause} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    ...params,
    page.limit,
    page.skip,
  )
  res.json({ success: true, message: 'Success', data: items.map(notificationOut), meta: meta(total, page, { unread }) })
})

router.get('/notifications/unread-count', requireUser, async (req, res) => ok(res, { count: await unreadCount(req.user.id) }))

router.patch('/notifications/read-all', requireUser, async (req, res) => {
  // Only the caller's own rows: broadcasts are shared and stay as they are.
  const { changes } = await run('UPDATE notifications SET is_read = 1, read_at = ? WHERE user_id = ? AND is_read = 0', at(Date.now()), req.user.id)
  ok(res, { updated: Number(changes) }, 'All notifications marked as read')
})

router.patch('/notifications/:notificationId/read', requireUser, async (req, res) => {
  // A broadcast row is shared, so marking it read marks it read for everyone (same as the Python service).
  // notification_reads will give everyone their own mark (phase B).
  await run(
    `UPDATE notifications SET is_read = 1, read_at = ? WHERE id = ? AND ${VISIBLE}`,
    at(Date.now()),
    req.params.notificationId,
    req.user.id,
  )
  ok(res, null, 'Marked as read')
})

router.delete('/notifications/:notificationId', requireUser, async (req, res) => {
  await run('DELETE FROM notifications WHERE id = ? AND user_id = ?', req.params.notificationId, req.user.id)
  ok(res, null, 'Notification removed')
})

const AUDIENCES = ['ALL', 'PASSENGER', 'BUS_OWNER', 'DRIVER', 'ADMIN', 'SUPER_ADMIN']

const BroadcastBody = z.object({
  title: pyStr({ min: 2, max: 120 }),
  message: pyStr({ min: 2, max: 500 }),
  type: pyEnum(ENUMS.notificationType).default('SYSTEM'),
  audience: pyEnum(AUDIENCES).default('ALL'),
  link: pyOpt(pyStr()),
})

router.post('/notifications/broadcast', requireAdmin, async (req, res) => {
  const { data: b } = pyBody(req, BroadcastBody)
  const content = { title: b.title, message: b.message, type: b.type, link: b.link ?? null }
  if (b.audience === 'ALL') {
    const notification = await notify({ userId: null, ...content })
    return ok(res, { id: notification.id, recipients: null }, 'Announcement published to all users', 201)
  }
  const userIds = (await all('SELECT id FROM users WHERE role = ? AND status = ? ORDER BY created_at, id', b.audience, 'ACTIVE')).map((u) => u.id)
  const count = await tx(() => notifyMany(userIds, content))
  ok(res, { recipients: count }, `Sent to ${count} ${b.audience.toLowerCase()} users`, 201)
})

export default router
