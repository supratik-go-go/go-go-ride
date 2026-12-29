// Checking a typed password. Per account as well as per internet address (app.js): someone using many
// addresses, or holding an unlocked phone, still gets only this many guesses at one account's password.
import { verifyPassword } from './credentials.js'
import { at, insert, scalar } from '../db.js'
import { ApiError } from '../utils/errors.js'
import { newId } from '../utils/ids.js'

const WRONG_PASSWORDS = 10
const WRONG_PASSWORD_MINUTES = 15

/** Resolves true or false; a wrong one is noted in the login history. After too many it answers 429 to right ones too. */
export async function passwordMatches(user, typed, ctx) {
  const since = at(Date.now() - WRONG_PASSWORD_MINUTES * 60000)
  const wrong = Number((await scalar("SELECT COUNT(id) FROM login_history WHERE user_id = ? AND status = 'FAILED' AND created_at >= ?", user.id, since)) || 0)
  if (wrong >= WRONG_PASSWORDS) throw ApiError.tooMany(`Too many wrong passwords. Wait ${WRONG_PASSWORD_MINUTES} minutes and try again.`)
  if (verifyPassword(typed, user.password)) return true
  await insert('login_history', { id: newId(), userId: user.id, device: ctx.device, ipAddress: ctx.ip, location: null, status: 'FAILED', createdAt: Date.now() })
  return false
}
