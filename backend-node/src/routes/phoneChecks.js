// Proving a mobile number: the person sends an SMS with a code from that number (services/phoneCheck.js).
import crypto from 'node:crypto'
import { Router } from 'express'
import { config } from '../config.js'
import { optionalUser } from '../middleware/auth.js'
import { findByPhone, needsNumber } from '../services/accounts.js'
import { checkStatus, smsReceived, startCheck } from '../services/phoneCheck.js'
import { linkSmsPhone, phoneChecksOn } from '../services/sms.js'
import { ApiError } from '../utils/errors.js'
import { ok } from '../utils/http.js'
import { body, oneOf, opt, phone, z } from '../validation/validate.js'

const router = Router()

/** Whether sign-up and password changes need a number check. */
router.get('/auth/phone-check', (req, res) => ok(res, { required: phoneChecksOn() }))

const PhoneCheckStartBody = z.object({
  purpose: oneOf(['REGISTER', 'RESET', 'CHANGE']),
  phone: opt(phone),
})

// REGISTER and RESET name the number; CHANGE is for the signed-in account's own number.
router.post('/auth/phone-check/start', optionalUser, async (req, res) => {
  const b = body(req, PhoneCheckStartBody)
  if (!phoneChecksOn()) throw new ApiError(503, 'Mobile number checks are not switched on yet.', 'SMS_NOT_READY')
  let number = b.phone
  if (b.purpose === 'CHANGE') {
    if (!req.user) throw ApiError.unauthorized()
    if (!req.user.phone) throw needsNumber()
    number = req.user.phone
  } else if (!number) {
    throw ApiError.badRequest('Enter your 10-digit mobile number')
  } else if (b.purpose === 'REGISTER' && (await findByPhone(number))) {
    throw ApiError.conflict('An account with this mobile number already exists')
  } else if (b.purpose === 'RESET' && !(await findByPhone(number))) {
    throw ApiError.notFound('No account with this mobile number')
  }
  // Usually linked at start already; if that failed, try again in the background (the person still
  // has to send the SMS), so a gateway problem never slows this answer down.
  linkSmsPhone()
  ok(res, await startCheck(number, b.purpose), 'Send the SMS to verify your number')
})

const PhoneCheckStatusBody = z.object({ checkId: z.string().max(64), checkToken: z.string().max(100) })

/** The app asks every few seconds until the SMS has arrived. */
router.post('/auth/phone-check/status', async (req, res) => {
  const b = body(req, PhoneCheckStatusBody)
  ok(res, { status: await checkStatus(b.checkId, b.checkToken) })
})

// The SMS phone posts every SMS it receives here (event sms:received). The key in the address keeps
// others out. Always 200 for a known key, or the phone keeps sending it again.
router.post('/sms/incoming/:key', async (req, res) => {
  const key = Buffer.from(String(req.params.key))
  const expected = Buffer.from(config.sms.webhookKey)
  if (key.length !== expected.length || !crypto.timingSafeEqual(key, expected)) throw ApiError.notFound()
  const sms = req.body?.payload || {}
  const matched = req.body?.event === 'sms:received' ? await smsReceived(sms.sender ?? sms.phoneNumber, sms.message) : false
  ok(res, { matched }, 'Received')
})

export default router
