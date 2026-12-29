// App v1.16: Add Bus Info also takes a photo of the bus itself (kind BUS) besides the ticket.
// Apps before v1.16 send no kind, so their photos stay tickets (the v1.11 cases).
const busPhoto = { path: 'files/ticket.jpg', type: 'image/jpeg' }
// A bus the passenger adds in the form; its photos go up right after, linked to it.
const myBus = {
  busName: 'Photo Test Bus',
  type: 'NON_AC',
  category: 'NORMAL',
  serviceDays: ['MON', 'TUE', 'WED'],
  stopages: [
    { stopName: 'Howrah Station', arrivalTime: '09:00', departureTime: '09:02' },
    { stopName: 'Esplanade', arrivalTime: '09:30', departureTime: '09:32' },
  ],
}
const addMyBus = async (get, post) => ({
  myBusId: (await post('/buses', myBus, 'passenger'))?.id,
  othersBusId: (await get('/buses?limit=1', 'admin'))?.[0]?.id,
})
const firstNewBusPhoto = async (get) => ({
  photoId: (await get('/admin/ticket-photos?status=NEW&kind=BUS', 'admin'))?.[0]?.id,
  someBusId: (await get('/buses?limit=1', 'admin'))?.[0]?.id,
})

const cases = [
  { name: 'bus photo: unknown kind', method: 'POST', path: '/ticket-photos', as: 'passenger', file: { ...busPhoto, fields: { kind: 'CAR' } } },
  { name: 'bus photo: send a non-photo', method: 'POST', path: '/ticket-photos', as: 'passenger', file: { path: 'files/bus-trips.xlsx', fields: { kind: 'BUS' } } },
  {
    name: 'bus photo: send',
    method: 'POST',
    path: '/ticket-photos',
    as: 'passenger',
    file: { ...busPhoto, fields: { kind: 'BUS', note: 'Seen at Ghatal bus stand' } },
    ignore: ['id', 'photoUrl'],
  },
  { name: 'bus photo: a ticket sent without kind stays a ticket', method: 'POST', path: '/ticket-photos', as: 'passenger', file: busPhoto, ignore: ['id', 'photoUrl'] },
  { name: 'bus photo: admin list of bus photos only', path: '/admin/ticket-photos?kind=BUS', as: 'admin', ignore: ['id', 'photoUrl'] },
  { name: 'bus photo: admin list, unknown kind', path: '/admin/ticket-photos?kind=CAR', as: 'admin' },
  {
    name: 'bus photo: used to add a bus',
    method: 'PATCH',
    path: (ctx) => `/admin/ticket-photos/${ctx.photoId}`,
    as: 'admin',
    prepare: firstNewBusPhoto,
    body: (ctx) => ({ status: 'USED', busId: ctx.someBusId }),
    ignore: ['id', 'photoUrl'],
  },

  // Sent with the Add Bus form (v1.16): linked to the bus the sender just added.
  {
    name: 'bus photo: with the bus I just added',
    method: 'POST',
    path: '/ticket-photos',
    as: 'passenger',
    prepare: addMyBus,
    file: (ctx) => ({ ...busPhoto, fields: { kind: 'BUS', busId: ctx.myBusId } }),
    ignore: ['id', 'photoUrl'],
  },
  { name: "bus photo: with someone else's bus", method: 'POST', path: '/ticket-photos', as: 'passenger', file: (ctx) => ({ ...busPhoto, fields: { kind: 'BUS', busId: ctx.othersBusId } }) },
  { name: 'bus photo: with an unknown bus', method: 'POST', path: '/ticket-photos', as: 'passenger', file: { ...busPhoto, fields: { kind: 'TICKET', busId: 'nope' } } },
  { name: 'bus photo: admin list for one bus', path: (ctx) => `/admin/ticket-photos?busId=${ctx.myBusId}`, as: 'admin', ignore: ['id', 'photoUrl'] },
]

export default cases
