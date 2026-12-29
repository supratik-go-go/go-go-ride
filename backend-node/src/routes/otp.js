// One-time codes for a mobile number. The live server sends no SMS, so codes are only made in
// development; there Forgot password uses emailCodes.js, or a number check (phoneChecks.js).
import { Router } from 'express'
import { config } from '../config.js'
import { at, byId, get, insert, run, scalar, tx, update } from '../db.js'
import { clientContext } from '../middleware/auth.js'
import { checkFields, findByPhone, issueSession } from '../services/accounts.js'
import { hashCode, hashPassword, verifyCode } from '../services/credentials.js'
import { useCheck } from '../services/phoneCheck.js'
import { ApiError } from '../utils/errors.js'
import { ok } from '../utils/http.js'
import { generateOtp, newId } from '../utils/ids.js'
import { ENUMS } from '../validation/enums.js'
import { body, name, oneOf, opt, password, phone, z } from '../validation/validate.js'

const router = Router()

const OtpRequestBody = z.object({ phone, purpose: oneOf(ENUMS.otpPurpose).default('LOGIN') })

router.post('/auth/otp/request', async (req, res) => {
  const b = body(req, OtpRequestBody)
  const recent = Number((await scalar('SELECT COUNT(id) FROM otp_codes WHERE phone = ? AND created_at >= ?', b.phone, at(Date.now() - 60000))) || 0)
  if (recent >= 3) throw ApiError.tooMany('Please wait a minute before requesting another code')
  // Forgot password only works for an account that exists.
  if (b.purpose === 'RESET' && !(await findByPhone(b.phone))) throw ApiError.notFound('No account with this mobile number')
  // The live server sends no SMS (people prove their number by sending one, see /auth/phone-check),
  // so a code here would never arrive. Apps before v1.12 asked for one to reset a password.
  if (config.isProd) {
    throw new ApiError(503, 'Update GO-GO Ride to reset your password, or contact GO-GO Ride support.', 'SMS_NOT_READY')
  }
  const code = generateOtp()
  const expiresAt = Date.now() + config.otpExpiryMinutes * 60000
  await insert('otp_codes', { id: newId(), phone: b.phone, codeHash: hashCode(code), purpose: b.purpose, expiresAt, consumedAt: null, attempts: 0, createdAt: Date.now() })
  console.log(`[otp] ${b.phone} -> ${config.echoOtp ? code : '******'} (expires ${new Date(expiresAt).toISOString()})`)
  const data = { phone: b.phone, expiresInSeconds: config.otpExpiryMinutes * 60 }
  if (config.echoOtp) data.devCode = code
  ok(res, data, 'Verification code sent')
})

const OtpVerifyBody = z.object({
  phone,
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
  purpose: oneOf(ENUMS.otpPurpose).default('LOGIN'),
  name: opt(name),
  role: opt(oneOf(ENUMS.publicRole)),
})

/** The latest unused code for this phone and purpose, if `code` matches; a wrong guess is counted. */
async function checkCode(phoneNumber, purpose, code) {
  const record = await get(
    'SELECT * FROM otp_codes WHERE phone = ? AND purpose = ? AND consumed_at IS NULL ORDER BY created_at DESC, id DESC LIMIT 1',
    phoneNumber,
    purpose,
  )
  if (!record) throw ApiError.badRequest('Request a new verification code')
  if (record.expiresAt < Date.now()) throw ApiError.badRequest('This code has expired')
  if (record.attempts >= config.otpMaxAttempts) throw ApiError.tooMany('Too many incorrect attempts, request a new code')
  if (!verifyCode(code, record.codeHash)) {
    await run('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', record.id)
    throw ApiError.badRequest('Incorrect verification code')
  }
  return record
}

router.post('/auth/otp/verify', async (req, res) => {
  const b = body(req, OtpVerifyBody)
  const record = await checkCode(b.phone, b.purpose, b.code)

  let isNewUser = false
  const user = await tx(async () => {
    const now = Date.now()
    await run('UPDATE otp_codes SET consumed_at = ? WHERE id = ?', at(now), record.id)
    let u = await findByPhone(b.phone)
    if (!u) {
      // The OTP doubles as sign-up: the phone is proven at this point.
      u = await insert('users', {
        id: newId(),
        name: (b.name || '').trim() || `Rider ${b.phone.slice(-4)}`,
        phone: b.phone,
        email: null,
        password: null,
        role: b.role || 'PASSENGER',
        pictureUrl: null,
        status: 'ACTIVE',
        phoneVerified: 1,
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
      })
      isNewUser = true
    } else if (!u.phoneVerified) {
      await update('users', u.id, { phoneVerified: 1, updatedAt: now })
    }
    return byId('users', u.id)
  })
  if (user.status !== 'ACTIVE') throw ApiError.forbidden(`Account is ${String(user.status).toLowerCase()}`)
  const session = await issueSession(user, clientContext(req))
  ok(res, { ...session, isNewUser }, isNewUser ? 'Welcome to GO-GO Ride' : 'Logged in successfully')
})

// ---------------------------------------------------------------- forgot password with a code or a number check

const PasswordResetBody = z.object({
  phone,
  code: opt(z.string().regex(/^\d{6}$/, 'Enter the 6-digit code')),
  newPassword: password,
  ...checkFields,
})

// A number check (purpose RESET) proves the phone; development builds can still use a code from
// /auth/otp/request. Every other sign-in of the account ends.
router.post('/auth/password/reset', async (req, res) => {
  const b = body(req, PasswordResetBody)
  const user = await findByPhone(b.phone)
  if (!user) throw ApiError.notFound('No account with this mobile number')
  if (!b.checkId && !b.code) throw ApiError.badRequest('Verify your mobile number first')
  const record = b.checkId ? null : await checkCode(b.phone, 'RESET', b.code)
  const now = Date.now()
  await tx(async () => {
    if (record) await run('UPDATE otp_codes SET consumed_at = ? WHERE id = ?', at(now), record.id)
    else await useCheck({ checkId: b.checkId, checkToken: b.checkToken, phone: b.phone, purpose: 'RESET' })
    await update('users', user.id, { password: hashPassword(b.newPassword), phoneVerified: 1, updatedAt: now })
    await run('UPDATE sign_in_sessions SET revoked_at = ? WHERE revoked_at IS NULL AND user_id = ?', at(now), user.id)
  })
  if (user.status !== 'ACTIVE') throw ApiError.forbidden(`Account is ${String(user.status).toLowerCase()}`)
  const session = await issueSession(await byId('users', user.id), clientContext(req))
  ok(res, session, 'Password changed. You are signed in.')
})

export default router
