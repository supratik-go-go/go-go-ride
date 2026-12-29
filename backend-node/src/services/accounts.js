// What every way of signing in shares: starting a session, finding an account, and the number check.
import { byId, get, insert, tx, update } from '../db.js'
import { userOut } from '../serialize.js'
import { ApiError } from '../utils/errors.js'
import { newId } from '../utils/ids.js'
import { opt, z } from '../validation/validate.js'
import { createAccessToken, createRefreshToken, hashToken } from './credentials.js'

/** Issue an access + refresh token pair. `recordLogin` adds a login-history row (not on refresh). */
export async function issueSession(user, ctx, { recordLogin = true } = {}) {
  const access = createAccessToken(user.id, user.role, user.phone)
  const { token: refresh, expiresAt } = createRefreshToken(user.id)
  const now = Date.now()
  await tx(async () => {
    await insert('sign_in_sessions', { id: newId(), userId: user.id, tokenHash: hashToken(refresh), expiresAt, revokedAt: null, createdAt: now })
    await update('users', user.id, { lastLoginAt: now, updatedAt: now })
    if (recordLogin) {
      await insert('login_history', { id: newId(), userId: user.id, device: ctx.device, ipAddress: ctx.ip, location: null, status: 'SUCCESS', createdAt: now })
    }
  })
  return { user: userOut(await byId('users', user.id)), accessToken: access, refreshToken: refresh }
}

export const findByPhone = (p) => get('SELECT * FROM users WHERE phone = ?', p)

// A finished number check from /auth/phone-check (both or neither).
export const checkFields = {
  checkId: opt(z.string().max(64)),
  checkToken: opt(z.string().max(100)),
}

// A Google sign-in has no mobile number until the person adds one; a password goes with the number.
export const needsNumber = () => new ApiError(400, 'Add your mobile number first (Settings > Mobile Number): you sign in with the number and password.', 'PHONE_MISSING')

// Apps before v1.12 don't know the check; they get this instead of a confusing field error.
export const updateApp = () => new ApiError(400, 'Verify your mobile number first: update GO-GO Ride to the latest version.', 'PHONE_CHECK_REQUIRED')
