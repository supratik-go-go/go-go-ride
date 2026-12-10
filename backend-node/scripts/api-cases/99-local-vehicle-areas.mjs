// v1.15: where a Local Vehicle driver works - places (localities, stands, bus stops), West Bengal
// districts and PIN codes - and up to 4 photos. Words match the driver's name, main area, vehicle
// number, places and districts; a PIN (or its first digits) matches any of the driver's PIN codes, and
// a whole PIN with nobody in it shows drivers in nearby PINs (meta.pinNearby).
const toto = {
  driverName: 'Test Toto',
  phone: '9000099997',
  area: 'Ghatal Bus Stand',
  vehicleType: 'TOTO_AUTO',
  carNumber: 'WB 33 T 1234',
  places: ['Daspur', 'Chandrakona Town', ' daspur ', ''],
  pinCodes: ['721212', '721211'],
}
const tours = { driverName: 'Test Tours', phone: '9000099996', area: 'Esplanade', vehicleType: 'TOURIST_BUS', districts: ['Kolkata', 'Howrah'] }
const photo = { path: 'files/ticket.jpg', type: 'image/jpeg' }
const NEW = ['id', 'url', 'photoUrl']
const myToto = async (get) => {
  const car = (await get('/local-cars/mine/list', 'driver'))?.find((c) => c.driverName === 'Test Toto')
  return { myToto: car?.id, totoPhoto: car?.photos?.[0]?.id }
}

const cases = [
  { name: 'areas: toto with places and PIN codes (repeats dropped)', method: 'POST', path: '/local-cars', as: 'driver', body: toto, ignore: ['id'] },
  { name: 'areas: tourist bus with districts', method: 'POST', path: '/local-cars', as: 'driver', body: tours, ignore: ['id'] },
  { name: 'areas: unknown district is refused', method: 'POST', path: '/local-cars', as: 'driver', body: { ...tours, districts: ['Kolkata', 'Gotham'] } },
  { name: 'areas: PIN starting with 0 is refused', method: 'POST', path: '/local-cars', as: 'driver', body: { ...toto, pinCodes: ['012345'] } },
  { name: 'areas: five-digit PIN is refused', method: 'POST', path: '/local-cars', as: 'driver', body: { ...toto, pinCodes: ['72121'] } },
  { name: 'areas: six PIN codes are refused', method: 'POST', path: '/local-cars', as: 'driver', body: { ...toto, pinCodes: ['721201', '721202', '721203', '721204', '721205', '721206'] } },
  { name: 'areas: eleven places are refused', method: 'POST', path: '/local-cars', as: 'driver', body: { ...toto, places: Array.from({ length: 11 }, (_, i) => `Place ${i + 1}`) } },
  { name: 'areas: places must be a list', method: 'POST', path: '/local-cars', as: 'driver', body: { ...toto, places: 'Daspur' } },
  { name: 'search: a place the driver serves', path: '/local-cars?search=daspur', ignore: ['id'] },
  { name: 'search: a district', path: '/local-cars?search=howrah&vehicleType=TOURIST_BUS', ignore: ['id'] },
  { name: 'search: by district', path: '/local-cars?district=Howrah', ignore: ['id'] },
  { name: 'search: a district the bus does not serve', path: '/local-cars?district=Purulia' },
  { name: 'search: an unknown district', path: '/local-cars?district=Gotham' },
  { name: 'search: vehicle number without spaces', path: '/local-cars?search=wb33t1234', ignore: ['id'] },
  { name: 'search: the second PIN code', path: '/local-cars?pinCode=721211', ignore: ['id'] },
  { name: 'search: first digits of a PIN', path: '/local-cars?pinCode=7212', ignore: ['id'] },
  { name: 'search: PIN with a space', path: '/local-cars?pinCode=721%20212', ignore: ['id'] },
  { name: 'search: nobody in the PIN, nearby PINs', path: '/local-cars?pinCode=721299', ignore: ['id'] },
  { name: 'search: nobody in or near the PIN', path: '/local-cars?pinCode=700099' },
  { name: 'search: no digits is no filter', path: '/local-cars?pinCode=abc&limit=1', ignore: ['id'] },
  { name: 'search: place, type and PIN together', path: '/local-cars?search=chandrakona&vehicleType=TOTO_AUTO&pinCode=721212', ignore: ['id'] },
  { name: 'areas: places replaced on edit', method: 'PATCH', path: (ctx) => `/local-cars/${ctx.myToto}`, as: 'driver', prepare: myToto, body: { places: ['Ghatal Hospital More'] }, ignore: ['id'] },
  { name: 'areas: PIN codes cleared on edit', method: 'PATCH', path: (ctx) => `/local-cars/${ctx.myToto}`, as: 'driver', body: { pinCodes: [] }, ignore: ['id'] },
  { name: 'areas: gone from PIN search after the edit', path: '/local-cars?pinCode=721211' },
  { name: 'areas: a bad district on edit', method: 'PATCH', path: (ctx) => `/local-cars/${ctx.myToto}`, as: 'driver', body: { districts: ['Nowhere'] } },
  { name: 'areas: an older listing has none', path: (ctx) => `/local-cars/${ctx.carId}`, ignore: ['reviews'] },
  { name: 'photos: not a photo', method: 'POST', path: (ctx) => `/local-cars/${ctx.myToto}/photos`, as: 'driver', file: { path: 'files/bus-trips.xlsx' } },
  { name: 'photos: someone else is refused', method: 'POST', path: (ctx) => `/local-cars/${ctx.myToto}/photos`, as: 'passenger', file: photo },
  { name: 'photos: no file', method: 'POST', path: (ctx) => `/local-cars/${ctx.myToto}/photos`, as: 'driver' },
  { name: 'photos: first', method: 'POST', path: (ctx) => `/local-cars/${ctx.myToto}/photos`, as: 'driver', file: photo, ignore: NEW },
  { name: 'photos: second', method: 'POST', path: (ctx) => `/local-cars/${ctx.myToto}/photos`, as: 'driver', file: photo, ignore: NEW },
  { name: 'photos: third', method: 'POST', path: (ctx) => `/local-cars/${ctx.myToto}/photos`, as: 'driver', file: photo, ignore: NEW },
  { name: 'photos: fourth', method: 'POST', path: (ctx) => `/local-cars/${ctx.myToto}/photos`, as: 'driver', file: photo, ignore: NEW },
  { name: 'photos: a fifth is refused', method: 'POST', path: (ctx) => `/local-cars/${ctx.myToto}/photos`, as: 'driver', file: photo },
  { name: 'photos: remove the first', method: 'DELETE', path: (ctx) => `/local-cars/${ctx.myToto}/photos/${ctx.totoPhoto}`, as: 'driver', prepare: myToto, ignore: NEW },
  { name: 'photos: remove one already gone', method: 'DELETE', path: (ctx) => `/local-cars/${ctx.myToto}/photos/${ctx.totoPhoto}`, as: 'driver' },
  { name: 'photos: an older app replaces the first', method: 'POST', path: (ctx) => `/local-cars/${ctx.myToto}/photo`, as: 'driver', file: photo, ignore: NEW },
  { name: 'photos: on the details page', path: (ctx) => `/local-cars/${ctx.myToto}`, ignore: NEW },
  { name: 'photos: the vehicle removed with its photos', method: 'DELETE', path: (ctx) => `/local-cars/${ctx.myToto}`, as: 'driver' },
]

export default cases
