// The fixed lists of values, the same words as in the database (mysql/schema.sql).

export const ENUMS = {
  role: ['PASSENGER', 'BUS_OWNER', 'DRIVER', 'ADMIN', 'SUPER_ADMIN'],
  publicRole: ['PASSENGER', 'BUS_OWNER', 'DRIVER'],
  userStatus: ['ACTIVE', 'INACTIVE', 'BLOCKED'],
  busType: ['AC', 'NON_AC'],
  busCategory: ['NORMAL', 'SUPER_FAST', 'EXPRESS', 'DELUXE'],
  busStatus: ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'],
  docType: ['RC_BOOK', 'ROUTE_PERMIT', 'INSURANCE', 'OTHER'],
  day: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
  recordStatus: ['ACTIVE', 'INACTIVE'],
  alarmStatus: ['ACTIVE', 'TRIGGERED', 'CANCELLED', 'EXPIRED'],
  favoriteType: ['BUS', 'ROUTE', 'STOP', 'LOCAL_CAR'],
  searchType: ['ROUTE', 'BUS_NUMBER', 'BUS_NAME'],
  vehicleType: ['CAR', 'AUTO', 'BIKE'],
  localVehicleType: ['TOTO_AUTO', 'CAR', 'TOURIST_BUS'],
  rideStatus: ['SCHEDULED', 'RUNNING', 'COMPLETED', 'CANCELLED'],
  bookingType: ['BUS', 'RIDE', 'LOCAL_CAR'],
  bookingStatus: ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'],
  paymentMode: ['CASH', 'UPI', 'CARD', 'WALLET'],
  paymentStatus: ['PENDING', 'PAID', 'REFUNDED', 'FAILED'],
  notificationType: ['SYSTEM', 'USER', 'PROMO', 'ALARM'],
  ticketCategory: ['GENERAL', 'BUS', 'BOOKING', 'PAYMENT', 'ACCOUNT'],
  ticketStatus: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  ticketPriority: ['LOW', 'NORMAL', 'HIGH'],
  otpPurpose: ['LOGIN', 'REGISTER', 'RESET'],
}
export const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN']
export const REMIND_BEFORE_OPTIONS = [30, 15, 5, 0]
// Buses waiting for an admin.
export const BUS_QUEUE = ['PENDING', 'UNDER_REVIEW']
