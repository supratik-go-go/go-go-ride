// Admin panel: the dashboard, the activity list, and reports with their CSV file.
import { Router } from 'express'
import { all, byId, scalar } from '../../db.js'
import { requireAdmin } from '../../middleware/auth.js'
import { activityLogOut, busOut } from '../../serialize.js'
import { dailySeries, dashboardStats, pyFloatStr, reportSummary, resolveRange, topRoutes } from '../../services/reports.js'
import { ok, okPage } from '../../utils/http.js'
import { isoZ } from '../../utils/time.js'
import { listQuery } from '../../validation/adminFields.js'
import { BUS_QUEUE } from '../../validation/enums.js'

const router = Router()

router.get('/admin/dashboard', requireAdmin, async (req, res) => {
  const window = resolveRange(req.query.from, req.query.to)

  const pending = await all('SELECT * FROM buses WHERE status IN (?, ?) ORDER BY submitted_at DESC, id LIMIT ? OFFSET ?', ...BUS_QUEUE, 5, 0)
  const activities = await all('SELECT * FROM activity_log ORDER BY created_at DESC, id LIMIT ? OFFSET ?', 8, 0)

  ok(res, {
    ...(await dashboardStats(window)),
    charts: await dailySeries(window),
    recentActivities: await Promise.all(
      activities.map(async (a) => {
        const actor = await byId('users', a.doneBy)
        return {
          id: a.id,
          action: a.action,
          message: a.message,
          entityType: a.itemType ?? null,
          entityId: a.itemId ?? null,
          createdAt: isoZ(a.createdAt),
          actor: actor ? { id: actor.id, name: actor.name } : null,
        }
      }),
    ),
    pendingRequests: await Promise.all(pending.map(busOut)),
    topRoutes: await topRoutes(window),
  })
})

router.get('/admin/activities', requireAdmin, async (req, res) => {
  const page = listQuery(req.query)
  const total = Number((await scalar('SELECT COUNT(id) FROM activity_log')) || 0)
  const items = await all('SELECT * FROM activity_log ORDER BY created_at DESC, id LIMIT ? OFFSET ?', page.limit, page.skip)
  okPage(res, await Promise.all(items.map(activityLogOut)), total, page)
})

router.get('/admin/reports', requireAdmin, async (req, res) => {
  const window = resolveRange(req.query.from, req.query.to)
  ok(res, {
    ...(await reportSummary(window)),
    series: await dailySeries(window),
    topRoutes: await topRoutes(window, 10),
  })
})

// The daily series as CSV (same text as Python: no trailing newline, revenue as a float).
router.get('/admin/reports/export', requireAdmin, async (req, res) => {
  const window = resolveRange(req.query.from, req.query.to)
  const lines = ['date,buses_added,bookings,revenue']
  for (const r of await dailySeries(window)) lines.push(`${r.date},${r.buses},${r.bookings},${pyFloatStr(r.revenue)}`)
  res
    .status(200)
    .set('Content-Type', 'text/csv; charset=utf-8')
    .set('Content-Disposition', 'attachment; filename="gogoride-report.csv"')
    .send(lines.join('\n'))
})

export default router
