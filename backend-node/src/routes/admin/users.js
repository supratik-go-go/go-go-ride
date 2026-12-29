// Admin panel: accounts.
import { Router } from 'express'
import { all, at, byId, get, insert, like, run, scalar, tx, update } from '../../db.js'
import { requireAdmin, requireSuperAdmin } from '../../middleware/auth.js'
import { userOut } from '../../serialize.js'
import { logActivity } from '../../services/activityLog.js'
import { hashPassword } from '../../services/credentials.js'
import { leaveActiveRooms } from '../../services/games.js'
import { ApiError } from '../../utils/errors.js'
import { ok, okPage } from '../../utils/http.js'
import { newId } from '../../utils/ids.js'
import { isoZ } from '../../utils/time.js'
import { listQuery, validateBody } from '../../validation/adminFields.js'
import { ADMIN_ROLES, ENUMS } from '../../validation/enums.js'

const router = Router()

router.get('/admin/users', requireAdmin, async (req, res) => {
  const page = listQuery(req.query, { role: ENUMS.role, status: ENUMS.userStatus })
  const where = []
  const params = []
  if (page.role) {
    where.push('role = ?')
    params.push(page.role)
  }
  if (page.status) {
    where.push('status = ?')
    params.push(page.status)
  }
  if (page.search) {
    where.push('(name LIKE ? OR phone LIKE ? OR email LIKE ?)')
    params.push(like(page.search), like(page.search), like(page.search))
  }
  const clause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const total = Number((await scalar(`SELECT COUNT(id) FROM users${clause}`, ...params)) || 0)
  const items = await all(`SELECT * FROM users${clause} ORDER BY created_at DESC, id LIMIT ? OFFSET ?`, ...params, page.limit, page.skip)
  okPage(res, items.map(userOut), total, page)
})

// User with buses, latest bookings and sign-ins.
router.get('/admin/users/:userId', requireAdmin, async (req, res) => {
  const userId = req.params.userId
  const user = await byId('users', userId)
  if (!user) throw ApiError.notFound('User not found')

  const buses = await all('SELECT * FROM buses WHERE owner_id = ? ORDER BY created_at, id', userId)
  const bookings = await all('SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC, id LIMIT ? OFFSET ?', userId, 10, 0)
  const logins = await all('SELECT * FROM login_history WHERE user_id = ? ORDER BY created_at DESC, id LIMIT ? OFFSET ?', userId, 10, 0)

  ok(res, {
    ...userOut(user),
    buses: buses.map((b) => ({ id: b.id, busNumber: b.busNumber, status: b.status })),
    bookings: bookings.map((b) => ({
      id: b.id,
      bookingRef: b.bookingNumber,
      amount: Number(b.amount),
      status: b.status,
      travelDate: isoZ(b.travelDate),
    })),
    logins: logins.map((l) => ({
      id: l.id,
      device: l.device ?? null,
      ipAddress: l.ipAddress ?? null,
      location: l.location ?? null,
      status: l.status,
      createdAt: isoZ(l.createdAt),
    })),
  })
})

const UserCreateBody = [
  { name: 'name', type: 'str', min: 2, max: 80, required: true },
  { name: 'phone', type: 'phone', required: true },
  { name: 'email', type: 'str' },
  { name: 'role', type: 'enum', values: ENUMS.role, required: true },
  // Trimmed like every string in the Python bodies.
  { name: 'password', type: 'str', min: 6, max: 72, required: true },
]

// Create a staff or owner account (super admin).
router.post('/admin/users', requireSuperAdmin, async (req, res) => {
  const b = validateBody(req, UserCreateBody)
  const admin = req.user
  if (await get('SELECT id FROM users WHERE phone = ?', b.phone)) {
    throw ApiError.conflict('An account with this mobile number already exists')
  }
  const user = await tx(async () => {
    const now = Date.now()
    const u = await insert('users', {
      id: newId(),
      name: b.name,
      phone: b.phone,
      email: b.email ?? null,
      password: hashPassword(b.password),
      role: b.role,
      pictureUrl: null,
      status: 'ACTIVE',
      phoneVerified: 0,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    })
    await logActivity({
      actorId: admin.id,
      action: 'USER_CREATED',
      entityType: 'USER',
      entityId: u.id,
      message: `${u.role} account created for ${u.name}`,
    })
    return u
  })
  ok(res, userOut(await byId('users', user.id)), 'User created', 201)
})

const UserUpdateBody = [
  { name: 'name', type: 'str', min: 2, max: 80 },
  { name: 'email', type: 'str' },
  { name: 'role', type: 'enum', values: ENUMS.role },
  { name: 'status', type: 'enum', values: ENUMS.userStatus },
]

// Update role or status.
router.patch('/admin/users/:userId', requireAdmin, async (req, res) => {
  const b = validateBody(req, UserUpdateBody)
  const admin = req.user
  const userId = req.params.userId

  // Only a super admin may hand out admin roles.
  if (b.role && ADMIN_ROLES.includes(b.role) && admin.role !== 'SUPER_ADMIN') {
    throw ApiError.forbidden('Only a super admin can assign admin roles')
  }
  if (userId === admin.id && b.status && b.status !== 'ACTIVE') {
    throw ApiError.badRequest('You cannot deactivate your own account')
  }
  if (userId === admin.id && b.role && b.role !== admin.role) {
    throw ApiError.badRequest('You cannot change your own role')
  }

  const user = await byId('users', userId)
  if (!user) throw ApiError.notFound('User not found')
  // Admin accounts (including super admins) can only be edited, blocked or
  // demoted by a super admin - otherwise any admin could lock out the owner.
  if (ADMIN_ROLES.includes(user.role) && user.id !== admin.id && admin.role !== 'SUPER_ADMIN') {
    throw ApiError.forbidden("Only a super admin can change another admin's account")
  }

  await tx(async () => {
    const now = Date.now()
    // Every field the client sent is written, nulls included (a null name/role/status
    // fails the NOT NULL constraint -> 400 DB_ERROR, as in Python).
    // A new email has to be confirmed by its owner before Forgot password uses it.
    const unconfirm = 'email' in b && b.email !== user.email ? { emailConfirmedAt: null } : {}
    if (Object.keys(b).length) await update('users', user.id, { ...b, ...unconfirm, updatedAt: now })
    // A blocked user's sessions must die immediately.
    if (b.status && b.status !== 'ACTIVE') {
      await run('UPDATE sign_in_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', at(now), user.id)
    }
  })
  ok(res, userOut(await byId('users', user.id)), 'User updated')
})

const dbError = () => new ApiError(400, 'Could not save the record', 'DB_ERROR')

// Delete a user (super admin).
//
// Mirrors what SQLAlchemy does when Python deletes the User object: the user's
// buses (with their stopages/documents/exceptions/reviews), alarms and favourites
// go with it, local cars are detached, and the database cascades the rest.
// Bookings are never deleted - SQLAlchemy tries to null Booking.userId, which
// fails (400 DB_ERROR); anything else still pointing at the user or its buses
// (audit log, tickets, rides, other users' bookings) fails the foreign key
// (400 INVALID_REFERENCE). Either way nothing is changed.
router.delete('/admin/users/:userId', requireSuperAdmin, async (req, res) => {
  const admin = req.user
  const userId = req.params.userId
  if (userId === admin.id) throw ApiError.badRequest('You cannot delete your own account')
  const user = await byId('users', userId)
  if (!user) throw ApiError.notFound('User not found')

  await tx(async () => {
    if (await get('SELECT id FROM bookings WHERE user_id = ? LIMIT 1', user.id)) throw dbError()
    await leaveActiveRooms(user.id)
    await run('UPDATE local_vehicles SET owner_id = NULL, updated_at = ? WHERE owner_id = ?', at(Date.now()), user.id)
    await run('DELETE FROM buses WHERE owner_id = ?', user.id)
    await run('DELETE FROM alarms WHERE user_id = ?', user.id)
    await run('DELETE FROM favorites WHERE user_id = ?', user.id)
    await run('DELETE FROM users WHERE id = ?', user.id)
  })
  ok(res, null, 'User deleted')
})

export default router
