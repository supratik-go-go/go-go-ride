// The owner's settings from Admin > Settings (app name, contact details).
import { insert } from '../db.js'
import { loadSettings } from '../serialize.js'

/** The single settings row, created with defaults on first use. */
export async function getSettingsRow() {
  let row = await loadSettings()
  if (!row) {
    await insert('app_settings', {
      id: 'global',
      appName: 'GO-GO Ride',
      supportEmail: 'support@gogoride.com',
      contactNumber: '+91 12345 43210',
      address: '123, Transport Office Road, Kolkata, West Bengal - 700001',
      updatedAt: Date.now(),
    })
    row = await loadSettings()
  }
  return row
}
