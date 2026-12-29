// The 5 AM morning quote (owner, 2026-12-11): a Bengali or English good-morning line, and wishes on
// festival days. The server is stopped at night on Hostinger and can't send anything at 5 AM, so
// the phone schedules the next 30 mornings itself each day the app opens. The channel is silent:
// the quote waits in the notification shade and never wakes anyone. Tapping it opens Home with
// the quote (?quote=<date>). Works for guests too. Every function is a no-op in the browser.

import { LocalNotifications } from '@capacitor/local-notifications'
import { morningQuoteService } from '../services/messagingService'
import { isNativeApp, platform } from './platform'

const CHANNEL_ID = 'morning-quotes'
export const MORNING_KIND = 'morning-quote'
const HOUR = 5
const OFF_KEY = 'gogo.morningQuote' // 'off' when the person turned it off
const ASKED_KEY = 'gogo.morningAsked' // asked for notification permission once
const SYNCED_KEY = 'gogo.morningSyncedOn' // date of the last schedule, once a day is enough
const SAVED_KEY = 'gogo.morningQuotes' // the scheduled quotes, to show one when it is tapped
// iOS keeps only 64 pending notifications and bus alarms need most of them.
const days = () => (platform() === 'ios' ? 4 : 30)
let channelReady = false

const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Stable integer id per date, far from the alarm ids' usual values. */
const idFor = (date) => 1900000000 + Math.round(Date.parse(`${date}T00:00:00Z`) / 86400000)

export const isMorningQuote = (n) => n?.extra?.kind === MORNING_KIND

function saved() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]')
  } catch {
    return []
  }
}

async function pendingMorning() {
  const pending = await LocalNotifications.getPending().catch(() => ({ notifications: [] }))
  return pending.notifications.filter(isMorningQuote).map((n) => ({ id: n.id }))
}

export const morningQuotes = {
  enabled: () => localStorage.getItem(OFF_KEY) !== 'off',

  /** A quote the phone scheduled for this date (YYYY-MM-DD), if any. */
  savedFor: (date) => saved().find((q) => q.date === date) || null,

  /** Turn the morning quote on or off on this phone. */
  async setEnabled(on) {
    if (on) localStorage.removeItem(OFF_KEY)
    else localStorage.setItem(OFF_KEY, 'off')
    localStorage.removeItem(SYNCED_KEY)
    if (on) return this.sync({ ask: true, force: true })
    await this.clear()
    return true
  },

  /**
   * Schedule the next mornings. `ask` asks for notification permission (only once ever, unless
   * `force`); without permission nothing happens. Offline, the quotes already scheduled stay.
   */
  async sync({ ask = false, force = false } = {}) {
    if (!isNativeApp()) return false
    if (!this.enabled()) {
      await this.clear()
      return false
    }
    let perm = await LocalNotifications.checkPermissions()
    if (perm.display !== 'granted') {
      if (!ask || (localStorage.getItem(ASKED_KEY) && !force)) return false
      localStorage.setItem(ASKED_KEY, '1')
      perm = await LocalNotifications.requestPermissions()
      if (perm.display !== 'granted') return false
    }
    const today = localDate()
    if (!force && localStorage.getItem(SYNCED_KEY) === today) return true
    const quotes = await morningQuoteService.next(days())
    if (!channelReady && platform() === 'android') {
      await LocalNotifications.createChannel({
        id: CHANNEL_ID,
        name: 'Morning quote',
        description: 'A good-morning quote at 5 AM, and wishes on festival days',
        importance: 2, // low: no sound or pop-up, it waits in the notification shade
        visibility: 1,
        vibration: false,
      })
      channelReady = true
    }
    const old = await pendingMorning()
    if (old.length) await LocalNotifications.cancel({ notifications: old }).catch(() => {})
    const now = Date.now()
    const upcoming = (quotes || []).filter((q) => {
      const [y, m, d] = q.date.split('-').map(Number)
      return new Date(y, m - 1, d, HOUR, 0, 0, 0).getTime() > now
    })
    if (upcoming.length) {
      // On the minute only where Android already allows it. Asking would open a settings page every day.
      const setting = await LocalNotifications.checkExactNotificationSetting().catch(() => null)
      const exact = setting?.exact_alarm === 'granted'
      await LocalNotifications.schedule({
        notifications: upcoming.map((q) => {
          const [y, m, d] = q.date.split('-').map(Number)
          const body = q.author ? `${q.text} — ${q.author}` : q.text
          return {
            id: idFor(q.date),
            title: q.title,
            body,
            largeBody: body,
            channelId: CHANNEL_ID,
            schedule: { at: new Date(y, m - 1, d, HOUR, 0, 0, 0), allowWhileIdle: true },
            isExactNotification: exact,
            extra: { kind: MORNING_KIND, date: q.date, link: `/home?quote=${q.date}` },
            smallIcon: 'ic_stat_notify',
            iconColor: '#0b2a7a',
          }
        }),
      })
    }
    localStorage.setItem(SAVED_KEY, JSON.stringify(quotes || []))
    localStorage.setItem(SYNCED_KEY, today)
    return true
  },

  /** Remove the scheduled morning quotes (turned off). */
  async clear() {
    if (!isNativeApp()) return
    const old = await pendingMorning()
    if (old.length) await LocalNotifications.cancel({ notifications: old }).catch(() => {})
  },
}
