// v1.15: the 5 AM morning quote (owner, 2026-12-11). Phones ask GET /morning-quotes for the next days
// and schedule them; a dated quote (a festival) wins on its day, every_year repeats it, other days take
// turns between Bengali and English. Admins keep the list. The clock is frozen at 2026-09-22.
const IDS = ['id', 'createdAt', 'updatedAt']
const festival = async (get) => ({ festival: (await get('/admin/morning-quotes?kind=FESTIVAL&search=Bijoya', 'admin'))?.[0]?.id })
const yearly = async (get) => ({ yearly: (await get('/admin/morning-quotes?kind=ENGLISH&search=Mahalaya', 'admin'))?.[0]?.id })

const cases = [
  { name: 'quotes: the next 3 days', path: '/morning-quotes?days=3' },
  { name: 'quotes: 14 days by default', path: '/morning-quotes' },
  { name: 'quotes: at most 31 days', path: '/morning-quotes?days=40' },
  { name: 'admin: festivals by date in the year', path: '/admin/morning-quotes?kind=FESTIVAL', as: 'admin' },
  { name: 'admin: not for passengers', path: '/admin/morning-quotes', as: 'passenger' },

  { name: 'admin: a festival needs its date', method: 'POST', path: '/admin/morning-quotes', as: 'admin', body: { kind: 'FESTIVAL', title: 'Shubho Bijoya', text: 'শুভ বিজয়ার প্রীতি ও শুভেচ্ছা।' } },
  { name: 'admin: not a real date', method: 'POST', path: '/admin/morning-quotes', as: 'admin', body: { kind: 'ENGLISH', text: 'Good morning!', showOn: '2026-02-30' } },
  { name: 'admin: every year needs a date', method: 'POST', path: '/admin/morning-quotes', as: 'admin', body: { kind: 'ENGLISH', text: 'Good morning!', everyYear: true } },
  { name: 'admin: text too short', method: 'POST', path: '/admin/morning-quotes', as: 'admin', body: { kind: 'BENGALI', text: 'হা' } },
  {
    name: 'admin: add a festival for tomorrow',
    method: 'POST',
    path: '/admin/morning-quotes',
    as: 'admin',
    body: { kind: 'FESTIVAL', title: 'Shubho Bijoya 🙏', text: 'শুভ বিজয়ার প্রীতি ও শুভেচ্ছা।', showOn: '2026-09-23' },
    ignore: IDS,
  },
  {
    name: 'admin: add a quote that repeats every year',
    method: 'POST',
    path: '/admin/morning-quotes',
    as: 'admin',
    body: { kind: 'ENGLISH', title: 'Mahalaya', text: 'Mahalaya morning: the Pujas are coming!', showOn: '2025-09-24', everyYear: true },
    ignore: IDS,
  },
  { name: 'quotes: the festival and the yearly day win', path: '/morning-quotes?days=3', ignore: ['id'] },

  { name: 'admin: a festival keeps its date', method: 'PATCH', path: (ctx) => `/admin/morning-quotes/${ctx.festival}`, as: 'admin', body: { showOn: null }, prepare: festival },
  { name: 'admin: turn the festival off', method: 'PATCH', path: (ctx) => `/admin/morning-quotes/${ctx.festival}`, as: 'admin', body: { active: false }, ignore: IDS },
  { name: 'admin: no longer every year', method: 'PATCH', path: (ctx) => `/admin/morning-quotes/${ctx.yearly}`, as: 'admin', body: { everyYear: false }, prepare: yearly, ignore: IDS },
  { name: 'quotes: an inactive or past quote is skipped', path: '/morning-quotes?days=3' },
  { name: 'admin: unknown quote', method: 'PATCH', path: '/admin/morning-quotes/nope', as: 'admin', body: { active: true } },
  { name: 'admin: delete', method: 'DELETE', path: (ctx) => `/admin/morning-quotes/${ctx.festival}`, as: 'admin' },
  { name: 'admin: delete again', method: 'DELETE', path: (ctx) => `/admin/morning-quotes/${ctx.festival}`, as: 'admin' },
  { name: 'admin: delete as a passenger', method: 'DELETE', path: (ctx) => `/admin/morning-quotes/${ctx.yearly}`, as: 'passenger' },
]

export default cases
