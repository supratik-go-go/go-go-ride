// Every group of API addresses, in the order they are tried. docs/API.md is written from this list
// (npm run docs), so a new route file only has to be added here. The web pages are in site.js.
import adminBuses from './admin/buses.js'
import adminDashboard from './admin/dashboard.js'
import adminSettings from './admin/settings.js'
import adminUsers from './admin/users.js'
import alarms from './alarms.js'
import auth from './auth.js'
import bookings from './bookings.js'
import buses from './buses.js'
import busRoutes from './busRoutes.js'
import contentReports from './contentReports.js'
import contributions from './contributions.js'
import emailCodes from './emailCodes.js'
import games from './games.js'
import googleSignIn from './googleSignIn.js'
import localCars from './localCars.js'
import morningQuotes from './morningQuotes.js'
import myRides from './myRides.js'
import notifications from './notifications.js'
import otp from './otp.js'
import phoneChecks from './phoneChecks.js'
import platform from './platform.js'
import policeNumbers from './policeNumbers.js'
import profile from './profile.js'
import rides from './rides.js'
import stops from './stops.js'
import support from './support.js'
import ticketPhotos from './ticketPhotos.js'

export const API_ROUTES = [
  { file: 'platform', router: platform, title: 'App version, stats, settings, news' },
  // signing in
  { file: 'auth', router: auth, title: 'Sign up, sign in, tokens, password' },
  { file: 'otp', router: otp, title: 'One-time codes for a mobile number (development only)' },
  { file: 'emailCodes', router: emailCodes, title: 'Codes by email: Forgot password, confirming an email' },
  { file: 'phoneChecks', router: phoneChecks, title: 'Proving a mobile number by sending an SMS' },
  { file: 'googleSignIn', router: googleSignIn, title: 'Sign in with Google' },
  { file: 'profile', router: profile, title: 'Profile, favourites, recent searches, delete account' },
  // buses
  { file: 'buses', router: buses, title: 'Bus search, bus details, reviews, owner bus listings' },
  { file: 'stops', router: stops, title: 'Bus stops, nearby stops, voice search' },
  { file: 'busRoutes', router: busRoutes, title: 'Bus routes' },
  { file: 'alarms', router: alarms, title: 'Arrival alarms' },
  { file: 'contributions', router: contributions, title: 'Add Route Information from users, admin review' },
  { file: 'ticketPhotos', router: ticketPhotos, title: 'Photos of bus tickets and buses from users, admin review' },
  // vehicles and rides
  { file: 'localCars', router: localCars, title: 'Local Vehicle listings' },
  { file: 'rides', router: rides, title: 'Running Car shared rides' },
  { file: 'bookings', router: bookings, title: 'Bookings' },
  { file: 'myRides', router: myRides, title: 'Rides a passenger took, for "How was your ride?" (ratings come after a ride)' },
  // everything else in the app
  { file: 'games', router: games, title: 'Online games, Ping Ball, leaderboard' },
  { file: 'morningQuotes', router: morningQuotes, title: 'The 5 AM morning quote: the next days for the phone to schedule, and the admin list' },
  { file: 'policeNumbers', router: policeNumbers, title: 'Local police numbers from users, admin review' },
  { file: 'contentReports', router: contentReports, title: 'Reports of reviews and listings, admin review' },
  { file: 'notifications', router: notifications, title: 'Notifications' },
  { file: 'support', router: support, title: 'Support tickets' },
  // admin panel
  { file: 'admin/dashboard', router: adminDashboard, title: 'Admin: dashboard, activity list, reports' },
  { file: 'admin/buses', router: adminBuses, title: 'Admin: bus approvals, Excel import' },
  { file: 'admin/users', router: adminUsers, title: 'Admin: accounts' },
  { file: 'admin/settings', router: adminSettings, title: 'Admin: settings' },
]
