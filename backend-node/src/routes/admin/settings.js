// Admin panel: the app's name and the contact details shown in the app and on the website.
import { Router } from 'express'
import { tx, update } from '../../db.js'
import { requireAdmin } from '../../middleware/auth.js'
import { settingsOut } from '../../serialize.js'
import { logActivity } from '../../services/activityLog.js'
import { getSettingsRow } from '../../services/settings.js'
import { ok } from '../../utils/http.js'
import { validateBody } from '../../validation/adminFields.js'

const router = Router()

router.get('/admin/settings', requireAdmin, async (req, res) => ok(res, settingsOut(await getSettingsRow())))

// Request field -> app_settings column; timezone, currency, dateFormat and timeFormat are accepted but
// no longer stored (the app never used them).
const SETTING_COLUMNS = { platformName: 'appName', platformEmail: 'supportEmail', contactNumber: 'contactNumber', address: 'address' }

const SettingsBody = [
  { name: 'platformName', type: 'str', min: 2, max: 80 },
  { name: 'platformEmail', type: 'str' },
  { name: 'contactNumber', type: 'str', max: 20 },
  { name: 'address', type: 'str', max: 200 },
  { name: 'timezone', type: 'str', max: 60 },
  { name: 'currency', type: 'str', max: 10 },
  { name: 'dateFormat', type: 'str', max: 20 },
  { name: 'timeFormat', type: 'enum', values: ['12h', '24h'] },
]

router.patch('/admin/settings', requireAdmin, async (req, res) => {
  const b = validateBody(req, SettingsBody)
  const admin = req.user
  const row = await getSettingsRow()
  // Python parity: a null for any of these (NOT NULL) columns makes the flush in
  // log_activity fail; Python swallows that, rolls everything back and still
  // answers "Settings saved" with the unchanged settings (and no audit entry).
  if (Object.values(b).some((v) => v === null)) return ok(res, settingsOut(row), 'Settings saved')

  const columns = Object.fromEntries(Object.entries(b).filter(([k]) => SETTING_COLUMNS[k]).map(([k, v]) => [SETTING_COLUMNS[k], v]))
  await tx(async () => {
    if (Object.keys(columns).length) await update('app_settings', row.id, { ...columns, updatedAt: Date.now() })
    await logActivity({
      actorId: admin.id,
      action: 'SETTINGS_UPDATED',
      entityType: 'SETTING',
      entityId: 'global',
      message: 'Platform settings updated',
    })
  })
  ok(res, settingsOut(await getSettingsRow()), 'Settings saved')
})

export default router
