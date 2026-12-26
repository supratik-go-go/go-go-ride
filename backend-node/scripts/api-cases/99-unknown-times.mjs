// The owner's sheet of 2026-12-26: "Bus ID" and "Stoppage" headers, one registration number on several
// rows (each row a run of its own), and buses whose times nobody knows yet ("time not known" in the app).
const sheet = { path: 'files/bus-ids.xlsx' }
const NEW_IDS = ['id', 'busId', 'stopId', 'fromStopId', 'toStopId', 'tripId']

const untimedBus = async (get) => {
  const bus = (await get('/buses/search?searchType=BUS_NAME&q=No%20Times%20Yet'))?.buses?.[0]
  const trip = (await get('/buses/search?from=Untimed%20Ghat&to=Untimed%20Bazar'))?.buses?.[0]
  return { untimedId: bus?.id, ghatId: trip?.from?.id, bazarId: trip?.to?.id }
}

const cases = [
  { name: 'bus ID sheet: check', method: 'POST', path: '/admin/buses/import', as: 'admin', file: sheet },
  { name: 'bus ID sheet: import', method: 'POST', path: '/admin/buses/import?apply=1', as: 'admin', file: { ...sheet, fields: { publish: 'true' } } },
  { name: 'bus ID sheet again: updates, no copies', method: 'POST', path: '/admin/buses/import', as: 'admin', file: sheet },

  { name: 'search: both runs of one number, unknown times last', path: '/buses/search?from=Untimed%20Ghat&to=Untimed%20Bazar', ignore: NEW_IDS },
  { name: 'search by duration: unknown times last', path: '/buses/search?from=Untimed%20Ghat&to=Untimed%20Bazar&sort=duration', ignore: NEW_IDS },
  { name: 'search after a time leaves unknown times out', path: '/buses/search?from=Untimed%20Ghat&to=Untimed%20Bazar&time=08:00', ignore: NEW_IDS },
  { name: 'search back: only the bus without times', path: '/buses/search?from=Untimed%20Bazar&to=Untimed%20Ghat', ignore: NEW_IDS },
  { name: 'search by number finds both runs', path: '/buses/search?searchType=BUS_NUMBER&q=WB67A1912', ignore: NEW_IDS },
  { name: 'bus details without times', path: (ctx) => `/buses/${ctx.untimedId}`, prepare: untimedBus, ignore: NEW_IDS },
  { name: 'stop page: unknown times last', path: (ctx) => `/stops/${ctx.ghatId}`, prepare: untimedBus, ignore: NEW_IDS },
  {
    name: 'no alarm for a bus without times',
    method: 'POST',
    path: '/alarms',
    as: 'passenger',
    prepare: untimedBus,
    body: (ctx) => ({ busId: ctx.untimedId, boardingStopId: ctx.ghatId, arrivalStopId: ctx.bazarId, date: ctx.today, remindBeforeMin: 15 }),
  },
  {
    name: 'Track Live on a bus without times notes no ride',
    method: 'POST',
    path: '/my-rides',
    as: 'passenger',
    prepare: untimedBus,
    body: (ctx) => ({ busId: ctx.untimedId, fromStopId: ctx.ghatId, toStopId: ctx.bazarId }),
  },
  { name: 'a later sheet with the times updates that bus', method: 'POST', path: '/admin/buses/import?apply=1', as: 'admin', file: { path: 'files/bus-ids-times.xlsx' } },
  { name: 'bus details once the times are known', path: (ctx) => `/buses/${ctx.untimedId}`, prepare: untimedBus, ignore: NEW_IDS },
]

export default cases
