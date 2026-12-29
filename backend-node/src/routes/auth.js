// Sign-up, sign-in with number and password, keeping a session, and changing the password.
// The other ways in: otp.js, emailCodes.js (Forgot password), phoneChecks.js, googleSignIn.js.
import { Router } from 'express'
import { at, byId, get, insert, run, tx, update } from '../db.js'
import { clientContext, requireUser } from '../middleware/auth.js'
import { userOut } from '../serialize.js'
import { checkFields, findByPhone, issueSession, needsNumber, updateApp } from '../services/accounts.js'
import { decodeRefreshToken, hashPassword, hashToken } from '../services/credentials.js'
import { passwordMatches } from '../services/passwordCheck.js'
import { useCheck } from '../services/phoneCheck.js'
import { phoneChecksOn } from '../services/sms.js'
import { ApiError } from '../utils/errors.js'
import { ok } from '../utils/http.js'
import { newId } from '../utils/ids.js'
import { ENUMS } from '../validation/enums.js'
import { body, name, oneOf, opt, password, phone, z } from '../validation/validate.js'

const router = Router()

// ---------------------------------------------------------------- register

// Email is required since v1.13: Forgot password sends its code there (owner's choice, no SMS).
const requiredEmail = z.preprocess(
  (v) => (typeof v === 'string' ? v.trim() : v),
  z.string({ error: 'Enter your email address' }).min(1, 'Enter your email address').email('Enter a valid email address'),
)

const RegisterBody = z.object({
  name,
  phone,
  email: requiredEmail,
  password,
  role: oneOf(ENUMS.publicRole).default('PASSENGER'),
  ...checkFields,
})

// Once number checks are switched on, a new account needs a check that proves its number.
router.post('/auth/register', async (req, res) => {
  const b = body(req, RegisterBody)
  if (await findByPhone(b.phone)) throw ApiError.conflict('An account with this mobile number already exists')
  if (b.email && (await get('SELECT id FROM users WHERE email = ?', b.email))) throw ApiError.conflict('An account with this email already exists')
  const checked = phoneChecksOn()
  if (checked && !b.checkId) throw updateApp()
  const now = Date.now()
  const user = await tx(async () => {
    if (checked) await useCheck({ checkId: b.checkId, checkToken: b.checkToken, phone: b.phone, purpose: 'REGISTER' })
    return insert('users', {
      id: newId(),
      name: b.name,
      phone: b.phone,
      email: b.email || null,
      password: hashPassword(b.password),
      role: b.role,
      pictureUrl: null,
      status: 'ACTIVE',
      phoneVerified: checked ? 1 : 0,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    })
  })
  ok(res, await issueSession(user, clientContext(req)), 'Account created successfully', 201)
})

// ---------------------------------------------------------------- password login

const LoginBody = z.object({
  phone,
  password: z.preprocess((v) => (typeof v === 'string' ? v.trim() : v), z.string().min(1, 'Field required')),
})

router.post('/auth/login', async (req, res) => {
  const b = body(req, LoginBody)
  const ctx = clientContext(req)
  const user = await findByPhone(b.phone)
  if (!user || !user.password) throw ApiError.unauthorized('Invalid mobile number or password')
  if (!(await passwordMatches(user, b.password, ctx))) throw ApiError.unauthorized('Invalid mobile number or password')
  if (user.status !== 'ACTIVE') throw ApiError.forbidden(`Account is ${String(user.status).toLowerCase()}`)
  ok(res, await issueSession(user, ctx), 'Logged in successfully')
})

// ---------------------------------------------------------------- refresh / logout

const RefreshBody = z.object({ refreshToken: z.string().min(10, 'String should have at least 10 characters') })

router.post('/auth/refresh', async (req, res) => {
  const b = body(req, RefreshBody)
  const payload = decodeRefreshToken(b.refreshToken)
  const stored = await get('SELECT * FROM sign_in_sessions WHERE token_hash = ?', hashToken(b.refreshToken))
  if (!stored || stored.revokedAt !== null || stored.expiresAt < Date.now()) {
    throw ApiError.unauthorized('Session expired, please sign in again')
  }
  const user = await byId('users', payload.sub)
  if (!user || user.status !== 'ACTIVE') throw ApiError.unauthorized('Account unavailable')
  // Works once, even when two requests bring the same token at the same time.
  const { changes } = await run('UPDATE sign_in_sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL', at(Date.now()), stored.id)
  if (!changes) throw ApiError.unauthorized('Session expired, please sign in again')
  // A token refresh is not a new sign-in, so it is not added to the login history.
  const session = await issueSession(user, clientContext(req), { recordLogin: false })
  ok(res, { accessToken: session.accessToken, refreshToken: session.refreshToken }, 'Session refreshed')
})

const LogoutBody = z.object({ refreshToken: opt(z.string()) })

router.post('/auth/logout', requireUser, async (req, res) => {
  const b = body(req, LogoutBody)
  if (b.refreshToken) {
    await run('UPDATE sign_in_sessions SET revoked_at = ? WHERE revoked_at IS NULL AND token_hash = ?', at(Date.now()), hashToken(b.refreshToken))
  } else {
    await run('UPDATE sign_in_sessions SET revoked_at = ? WHERE revoked_at IS NULL AND user_id = ?', at(Date.now()), req.user.id)
  }
  ok(res, null, 'Logged out')
})

// ---------------------------------------------------------------- me / change password

router.get('/auth/me', requireUser, (req, res) => ok(res, userOut(req.user)))

const ChangePasswordBody = z.object({
  currentPassword: opt(z.preprocess((v) => (typeof v === 'string' ? v.trim() : v), z.string())),
  newPassword: password,
  ...checkFields,
})

// Once number checks are on, the account's own number proves the person (no current password
// needed); before that, the current password does.
router.post('/auth/change-password', requireUser, async (req, res) => {
  const b = body(req, ChangePasswordBody)
  const user = req.user
  if (!user.phone) throw needsNumber()
  const checked = phoneChecksOn()
  if (checked && !b.checkId) throw updateApp()
  if (!checked && user.password) {
    if (!b.currentPassword) throw ApiError.badRequest('Current password is required')
    if (!(await passwordMatches(user, b.currentPassword, clientContext(req)))) throw ApiError.badRequest('Current password is incorrect')
  }
  await tx(async () => {
    if (checked) await useCheck({ checkId: b.checkId, checkToken: b.checkToken, phone: user.phone, purpose: 'CHANGE' })
    await update('users', user.id, { password: hashPassword(b.newPassword), updatedAt: Date.now() })
    await run('UPDATE sign_in_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', at(Date.now()), user.id)
  })
  ok(res, null, 'Password updated, please sign in again')
})

export default router
