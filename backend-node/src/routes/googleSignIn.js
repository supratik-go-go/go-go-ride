// Sign in with Google (services/google.js), and adding a mobile number to such an account later.
import { Router } from 'express'
import { config } from '../config.js'
import { byId, get, insert, tx, update } from '../db.js'
import { clientContext, requireUser } from '../middleware/auth.js'
import { userOut } from '../serialize.js'
import { checkFields, findByPhone, issueSession, updateApp } from '../services/accounts.js'
import { googleOn, verifyGoogleToken } from '../services/google.js'
import { useCheck } from '../services/phoneCheck.js'
import { phoneChecksOn } from '../services/sms.js'
import { ApiError } from '../utils/errors.js'
import { ok } from '../utils/http.js'
import { newId } from '../utils/ids.js'
import { body, phone, z } from '../validation/validate.js'

const router = Router()

/** The Google client ID the app signs in with; null hides the Google button. */
router.get('/auth/google', (req, res) => ok(res, { clientId: config.google.clientId || null }))

const GoogleBody = z.object({ idToken: z.string().min(20).max(4096) })

// A new Google account gets a GO-GO Ride account with no mobile number (added later in Settings).
// A Gmail address that is already on an account is not joined to it: that account's email was typed,
// never proved, so its owner signs in with the mobile number instead.
router.post('/auth/google', async (req, res) => {
  if (!googleOn()) throw new ApiError(503, 'Google sign-in is not switched on yet.', 'GOOGLE_NOT_READY')
  const b = body(req, GoogleBody)
  const google = await verifyGoogleToken(b.idToken)
  const login = await get("SELECT user_id FROM user_logins WHERE provider = 'GOOGLE' AND subject = ?", google.sub)
  let user = login ? await byId('users', login.userId) : null
  const isNewUser = !user
  if (!user) {
    if (await get('SELECT id FROM users WHERE email = ?', google.email)) {
      throw ApiError.conflict('This Gmail is already on a GO-GO Ride account. Sign in with that mobile number and password.')
    }
    const now = Date.now()
    user = await tx(async () => {
      const created = await insert('users', {
        id: newId(),
        name: google.name,
        phone: null,
        email: google.email,
        // Google has confirmed the Gmail.
        emailConfirmedAt: now,
        password: null,
        role: 'PASSENGER',
        pictureUrl: null,
        status: 'ACTIVE',
        phoneVerified: 0,
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
      })
      await insert('user_logins', { id: newId(), userId: created.id, provider: 'GOOGLE', subject: google.sub, email: google.email, createdAt: now })
      return created
    })
  }
  if (user.status !== 'ACTIVE') throw ApiError.forbidden(`Account is ${String(user.status).toLowerCase()}`)
  const session = await issueSession(user, clientContext(req))
  ok(res, { ...session, isNewUser }, isNewUser ? 'Welcome to GO-GO Ride' : 'Logged in successfully')
})

const AddPhoneBody = z.object({ phone, ...checkFields })

// After a Google sign-in: the person adds their mobile number, proved like a sign-up once checks are on.
router.post('/users/me/phone', requireUser, async (req, res) => {
  const b = body(req, AddPhoneBody)
  const user = req.user
  if (user.phone) throw ApiError.badRequest('Your account already has a mobile number')
  if (await findByPhone(b.phone)) throw ApiError.conflict('An account with this mobile number already exists')
  const checked = phoneChecksOn()
  if (checked && !b.checkId) throw updateApp()
  await tx(async () => {
    if (checked) await useCheck({ checkId: b.checkId, checkToken: b.checkToken, phone: b.phone, purpose: 'REGISTER' })
    await update('users', user.id, { phone: b.phone, phoneVerified: checked ? 1 : 0, updatedAt: Date.now() })
  })
  ok(res, userOut(await byId('users', user.id)), 'Mobile number added')
})

export default router
