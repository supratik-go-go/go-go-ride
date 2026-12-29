// v1.18: people report a review or a local vehicle listing (Google Play asks for it); admins hide it or
// keep it. Uses the reviews left by 99-rate-after-ride.
const BUS_S12 = 'cmua7ihe6001sx4rgeb0nvsvb'
const CAR_DRIVER = 'cmua7ihf3003h3t4alvckh8n5' // owned by the driver account
const CAR_UNOWNED = 'cmua7ihf3003jw0idjtxwqzmn'
const IDS = ['id', 'createdAt']

const theReview = async (get) => ({ reviewId: (await get(`/buses/${BUS_S12}/reviews?limit=50`, 'public')).find((r) => r.comment === 'On time and clean')?.id })
const theReports = async (get) => {
  const list = await get('/admin/content-reports?status=NEW', 'admin')
  return { reviewReport: list.find((r) => r.kind === 'REVIEW')?.id, carReport: list.find((r) => r.kind === 'VEHICLE')?.id }
}
const send = (name, as, body, more = {}) => ({ name: `report: ${name}`, method: 'POST', path: '/content-reports', as, body, ...more })
const settle = (name, key, status) => ({ name: `report: ${name}`, method: 'PATCH', path: (ctx) => `/admin/content-reports/${ctx[key]}`, as: 'admin', body: { status }, ignore: IDS })
const review = (reason, details) => (ctx) => ({ kind: 'REVIEW', id: ctx.reviewId, reason, details })

export default [
  send('a review', 'driver', review('OFFENSIVE', 'Not a nice thing to say'), { prepare: theReview }),
  send('the same review again', 'driver', review('SPAM')),
  send('signed out', 'public', review('SPAM')),
  send('your own review', 'passenger', review('SPAM')),
  send('a review that is not there', 'passenger', { kind: 'REVIEW', id: 'nope', reason: 'SPAM' }),
  send('without a reason', 'driver', { kind: 'REVIEW', id: 'nope' }),
  send('an unknown reason', 'driver', { kind: 'REVIEW', id: 'nope', reason: 'BORING' }),
  send('a listing', 'passenger', { kind: 'VEHICLE', id: CAR_UNOWNED, reason: 'OTHER' }),
  send('your own listing', 'driver', { kind: 'VEHICLE', id: CAR_DRIVER, reason: 'OTHER' }),
  { name: 'reports: list as passenger', path: '/admin/content-reports', as: 'passenger', mode: 'status' },
  { name: 'reports: waiting', path: '/admin/content-reports?status=NEW', as: 'admin', ignore: IDS },
  { name: 'reports: admins are told', path: '/notifications?limit=2', as: 'admin', ignore: IDS },
  { ...settle('hide the review', 'reviewReport', 'REMOVED'), prepare: theReports },
  { name: 'reviews: the hidden one is gone', path: `/buses/${BUS_S12}/reviews`, ignore: IDS },
  send('a hidden review', 'driver', review('SPAM')),
  settle('put the review back', 'reviewReport', 'KEPT'),
  { name: 'reviews: it is back', path: `/buses/${BUS_S12}/reviews`, ignore: IDS },
  settle('switch the listing off', 'carReport', 'REMOVED'),
  { name: 'local cars: the listing is gone', path: '/local-cars?limit=50', mode: 'full', ignore: IDS },
  settle('switch the listing on again', 'carReport', 'KEPT'),
  { name: 'report: unknown report', method: 'PATCH', path: '/admin/content-reports/nope', as: 'admin', body: { status: 'KEPT' } },
  { name: 'reports: kept', path: '/admin/content-reports?status=KEPT', as: 'admin', ignore: [...IDS, 'reviewedAt'] },
  { name: 'reports: unknown status', path: '/admin/content-reports?status=LOST', as: 'admin' },
]
