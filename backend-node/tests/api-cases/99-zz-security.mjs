// Security review before Google Play (2026-12-29): a listing removed after a report stays removed, the
// Verified badge goes when the checked details change, a file has to be what it says it is, wrong
// passwords are counted everywhere a password is asked for, and a deleted account leaves no name behind.
// Runs last: it locks the owner account's password checks (the clock is frozen, so for good).
import jwt from 'jsonwebtoken'

const BUS_S12 = 'cmua7ihe6001sx4rgeb0nvsvb'
const IDS = ['id', 'createdAt']
const taxi = { driverName: 'Safe Taxi', phone: '9000088001', area: 'Ghatal', vehicleType: 'CAR', carNumber: 'WB 33 S 0001' }
const fakePhoto = { path: 'files/not-a-photo.jpg', type: 'image/jpeg' }

const myTaxi = async (get) => ({ taxi: (await get('/local-cars/mine/list', 'driver'))?.find((c) => c.driverName === 'Safe Taxi')?.id })
const taxiPath = (more = '') => (ctx) => `/local-cars/${ctx.taxi}${more}`
const change = (name, as, body) => ({ name: `taxi: ${name}`, method: 'PATCH', path: taxiPath(), as, body, ignore: IDS })
const taxiReport = async (get, post, ctx) => {
  await post('/content-reports', { kind: 'VEHICLE', id: ctx.taxi, reason: 'UNSAFE' }, 'owner')
  return { taxiReport: (await get('/admin/content-reports?status=NEW', 'admin')).find((r) => r.vehicle?.id === ctx.taxi)?.id }
}

const mina = { sub: '100000000000000000088', email: 'mina.das@example.com', name: 'Mina Das' }
const googleToken = (claims) =>
  jwt.sign({ iss: 'https://accounts.google.com', aud: 'check-client.apps.googleusercontent.com', email_verified: true, ...claims }, globalThis.googleTestKey, {
    algorithm: 'RS256',
    keyid: 'check-google-key',
    expiresIn: '1h',
  })
const minaSignsIn = async (get, post) => ({ mina: await post('/auth/google', { idToken: googleToken(mina) }) })
const named = (reply) => ({
  withHerName: reply.data.filter((a) => a.message.includes('Mina Das')).length,
  deletedLater: reply.data.filter((a) => a.message === 'Done from an account that was deleted later').length,
})

export default [
  // ------------------------------------------------------------ local vehicles
  { name: 'taxi: added', method: 'POST', path: '/local-cars', as: 'driver', body: taxi, ignore: IDS },
  { name: 'taxi: verified', method: 'PATCH', path: taxiPath('/verify'), as: 'admin', prepare: myTaxi, body: { verified: true }, ignore: IDS },
  change('a new area keeps the badge', 'driver', { area: 'Daspur' }),
  change('the same number keeps the badge', 'driver', { phone: '+91 90000 88001' }),
  change('another phone number takes the badge away', 'driver', { phone: '9000088002' }),
  change('not a phone number', 'driver', { phone: 'call me' }),
  change('a vehicle number that is too long', 'driver', { carNumber: 'WB 33 S 0001 WB 33 S 0001' }),
  { name: 'taxi: removed after a report', method: 'PATCH', path: (ctx) => `/admin/content-reports/${ctx.taxiReport}`, as: 'admin', prepare: taxiReport, body: { status: 'REMOVED' }, ignore: [...IDS, 'reviewedAt'] },
  change('the driver cannot switch it on again', 'driver', { status: 'ACTIVE' }),
  change('the driver can still edit it', 'driver', { area: 'Ghatal' }),
  change('an admin can switch it on', 'admin', { status: 'ACTIVE' }),
  change('then the driver can pause it', 'driver', { status: 'INACTIVE' }),
  change('and switch it on', 'driver', { status: 'ACTIVE' }),
  {
    name: 'taxi: an eleventh listing is refused',
    method: 'POST',
    path: '/local-cars',
    as: 'driver',
    prepare: async (get, post) => {
      const have = (await get('/local-cars/mine/list', 'driver')).length
      for (let i = have; i < 10; i += 1) await post('/local-cars', { ...taxi, driverName: `Taxi ${i}` }, 'driver')
      return {}
    },
    body: taxi,
  },

  // ------------------------------------------------------------ files
  { name: 'files: a web page named .jpg as a car photo', method: 'POST', path: taxiPath('/photos'), as: 'driver', file: fakePhoto },
  { name: 'files: a web page named .jpg as a profile photo', method: 'POST', path: '/users/me/avatar', as: 'driver', file: fakePhoto },
  { name: 'files: a web page named .jpg as a ticket', method: 'POST', path: '/ticket-photos', as: 'driver', file: fakePhoto },

  // ------------------------------------------------------------ bookings
  {
    name: 'book: choosing UPI does not make it paid',
    method: 'POST',
    path: '/bookings',
    as: 'driver',
    body: { type: 'BUS', busId: BUS_S12, travelDate: '2026-12-01', paymentMode: 'UPI' },
    ignore: ['bus', ...IDS, 'bookingNumber', 'bookingRef'],
  },

  // ------------------------------------------------------------ very long texts (each used to hold the server for seconds or minutes)
  { name: 'long: an email of 900,000 letters', method: 'PATCH', path: '/users/me', as: 'driver', body: { email: `a@${'.'.repeat(900_000)}@` } },
  { name: 'long: a rating of 6,000 digits', path: `/local-cars?minRating=${'1'.repeat(6000)}x` },
  { name: 'long: a spoken trip', method: 'POST', path: '/stops/voice-trip', body: { heard: Array.from({ length: 5 }, () => 'howrah maidan to esplanade '.repeat(7).trim()) } },

  // ------------------------------------------------------------ deleting an account
  { name: 'delete: she sends a police number', method: 'POST', path: '/police-numbers', prepare: minaSignsIn, token: (ctx) => ctx.mina?.accessToken, body: { stationName: 'Mina Road PS', area: 'Mina Road', phone: '03222 255 001' }, ignore: IDS },
  { name: 'delete: the admin log names her', path: '/admin/activities?limit=100', as: 'admin', pick: named },
  { name: 'delete: her account', method: 'DELETE', path: '/users/me', token: (ctx) => ctx.mina?.accessToken, body: {} },
  { name: 'delete: the admin log no longer names her', path: '/admin/activities?limit=100', as: 'admin', pick: named },

  // ------------------------------------------------------------ wrong passwords
  ...Array.from({ length: 11 }, (_, i) => ({
    name: `password: wrong one for a confirmation code (${i + 1})`,
    method: 'POST',
    path: '/users/me/email/code',
    as: 'owner',
    body: { email: 'owner.new@example.com', password: 'not-the-password' },
  })),
  { name: 'password: deleting the account is locked too', method: 'DELETE', path: '/users/me', as: 'owner', body: { password: 'not-the-password' } },
  { name: 'password: and so is signing in', method: 'POST', path: '/auth/login', body: (ctx) => ({ phone: ctx.users.owner.phone, password: 'not-the-password' }) },
]
