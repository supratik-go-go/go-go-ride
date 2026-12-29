# GO-GO Ride API

Every address below starts with `https://go-goride.com/api`. Generated from `backend-node/src/routes/` by `npm run docs` (in `backend-node`): do not edit by hand.

Every reply has the same shape: `{ success, message, data, meta }`, and on errors `{ success: false, message, code, details? }`.
Send `Authorization: Bearer <accessToken>` for anything that needs a signed-in user.

## App version, stats, settings, news (6)

Code: `backend-node/src/routes/platform.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/health` | anyone |
| GET | `/app-version` | anyone |
| GET | `/news` | anyone |
| GET | `/stats` | anyone |
| GET | `/settings` | anyone |
| GET | `/internal/run-alarms` | the server timer (needs the CRON_KEY secret) |

## Sign up, sign in, tokens, password (6)

Code: `backend-node/src/routes/auth.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| POST | `/auth/register` | anyone |
| POST | `/auth/login` | anyone |
| POST | `/auth/refresh` | anyone |
| POST | `/auth/logout` | signed in |
| GET | `/auth/me` | signed in |
| POST | `/auth/change-password` | signed in |

## One-time codes for a mobile number (development only) (3)

Code: `backend-node/src/routes/otp.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| POST | `/auth/otp/request` | anyone |
| POST | `/auth/otp/verify` | anyone |
| POST | `/auth/password/reset` | anyone |

## Codes by email: Forgot password, confirming an email (4)

Code: `backend-node/src/routes/emailCodes.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| POST | `/auth/password/email-code` | anyone |
| POST | `/auth/password/reset-by-email` | anyone |
| POST | `/users/me/email/code` | signed in |
| POST | `/users/me/email/confirm` | signed in |

## Proving a mobile number by sending an SMS (4)

Code: `backend-node/src/routes/phoneChecks.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/auth/phone-check` | anyone |
| POST | `/auth/phone-check/start` | anyone (more if signed in) |
| POST | `/auth/phone-check/status` | anyone |
| POST | `/sms/incoming/:key` | anyone |

## Sign in with Google (3)

Code: `backend-node/src/routes/googleSignIn.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/auth/google` | anyone |
| POST | `/auth/google` | anyone |
| POST | `/users/me/phone` | signed in |

## Profile, favourites, recent searches, delete account (11)

Code: `backend-node/src/routes/profile.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/users/me` | signed in |
| DELETE | `/users/me` | signed in |
| PATCH | `/users/me` | signed in |
| POST | `/users/me/avatar` | signed in |
| GET | `/users/me/login-activity` | signed in |
| GET | `/users/me/favorites` | signed in |
| POST | `/users/me/favorites` | signed in |
| DELETE | `/users/me/favorites` | signed in |
| GET | `/users/me/recent-searches` | signed in |
| DELETE | `/users/me/recent-searches` | signed in |
| DELETE | `/users/me/recent-searches/:searchId` | signed in |

## Bus search, bus details, reviews, owner bus listings (12)

Code: `backend-node/src/routes/buses.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/buses/search` | anyone (more if signed in) |
| GET | `/buses` | anyone (more if signed in) |
| GET | `/buses/mine/list` | signed in |
| GET | `/buses/:busId` | anyone (more if signed in) |
| POST | `/buses` | signed in |
| PATCH | `/buses/:busId` | signed in |
| DELETE | `/buses/:busId` | signed in |
| POST | `/buses/:busId/documents` | signed in |
| POST | `/buses/:busId/exceptions` | signed in |
| DELETE | `/buses/:busId/exceptions/:exceptionId` | signed in |
| GET | `/buses/:busId/reviews` | anyone (more if signed in) |
| POST | `/buses/:busId/reviews` | signed in |

## Bus stops, nearby stops, voice search (8)

Code: `backend-node/src/routes/stops.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| POST | `/stops/voice-trip` | anyone |
| GET | `/stops` | anyone |
| GET | `/stops/nearby` | anyone |
| GET | `/stops/:stopId` | anyone |
| POST | `/stops` | signed in |
| PATCH | `/stops/:stopId` | signed in |
| DELETE | `/stops/:stopId` | signed in |
| POST | `/stops/:stopId/merge` | signed in |

## Bus routes (6)

Code: `backend-node/src/routes/busRoutes.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/routes` | anyone |
| GET | `/routes/popular` | anyone |
| GET | `/routes/:routeId` | anyone |
| POST | `/routes` | signed in |
| PATCH | `/routes/:routeId` | signed in |
| DELETE | `/routes/:routeId` | signed in |

## Arrival alarms (4)

Code: `backend-node/src/routes/alarms.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/alarms` | signed in |
| POST | `/alarms` | signed in |
| PATCH | `/alarms/:id` | signed in |
| DELETE | `/alarms/:id` | signed in |

## Add Route Information from users, admin review (4)

Code: `backend-node/src/routes/contributions.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| POST | `/route-submissions` | signed in |
| GET | `/route-submissions/mine` | signed in |
| GET | `/admin/route-requests` | signed in |
| PATCH | `/admin/route-requests/:id` | signed in |

## Photos of bus tickets and buses from users, admin review (3)

Code: `backend-node/src/routes/ticketPhotos.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| POST | `/ticket-photos` | signed in |
| GET | `/admin/ticket-photos` | signed in |
| PATCH | `/admin/ticket-photos/:id` | signed in |

## Local Vehicle listings (11)

Code: `backend-node/src/routes/localCars.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/local-cars` | anyone |
| GET | `/local-cars/mine/list` | signed in |
| GET | `/local-cars/:id` | anyone (more if signed in) |
| POST | `/local-cars` | signed in |
| PATCH | `/local-cars/:id` | signed in |
| POST | `/local-cars/:id/photo` | signed in |
| POST | `/local-cars/:id/photos` | signed in |
| DELETE | `/local-cars/:id/photos/:photoId` | signed in |
| DELETE | `/local-cars/:id` | signed in |
| PATCH | `/local-cars/:id/verify` | signed in |
| POST | `/local-cars/:id/reviews` | signed in |

## Running Car shared rides (7)

Code: `backend-node/src/routes/rides.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/rides/status` | anyone |
| POST | `/rides/notify-me` | anyone (more if signed in) |
| GET | `/rides` | anyone |
| GET | `/rides/:id` | anyone |
| POST | `/rides` | signed in |
| PATCH | `/rides/:id` | signed in |
| DELETE | `/rides/:id` | signed in |

## Bookings (5)

Code: `backend-node/src/routes/bookings.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/bookings` | signed in |
| GET | `/bookings/:id` | signed in |
| POST | `/bookings` | signed in |
| PATCH | `/bookings/:id/cancel` | signed in |
| PATCH | `/bookings/:id/status` | signed in |

## Rides a passenger took, for "How was your ride?" (ratings come after a ride) (3)

Code: `backend-node/src/routes/myRides.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/my-rides/to-rate` | signed in |
| POST | `/my-rides` | signed in |
| POST | `/my-rides/:id/dismiss` | signed in |

## Online games, Ping Ball, leaderboard (9)

Code: `backend-node/src/routes/games.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/games/leaderboard` | anyone (more if signed in) |
| GET | `/games/pingball/best` | signed in |
| POST | `/games/pingball/score` | signed in |
| POST | `/games/rooms/join` | signed in |
| GET | `/games/rooms/:id` | signed in |
| POST | `/games/rooms/:id/move` | signed in |
| POST | `/games/rooms/:id/leave` | signed in |
| POST | `/games/:game/quick` | signed in |
| POST | `/games/:game/private` | signed in |

## The 5 AM morning quote: the next days for the phone to schedule, and the admin list (5)

Code: `backend-node/src/routes/morningQuotes.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/morning-quotes` | anyone |
| GET | `/admin/morning-quotes` | signed in |
| POST | `/admin/morning-quotes` | signed in |
| PATCH | `/admin/morning-quotes/:id` | signed in |
| DELETE | `/admin/morning-quotes/:id` | signed in |

## Local police numbers from users, admin review (5)

Code: `backend-node/src/routes/policeNumbers.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/police-numbers` | anyone |
| POST | `/police-numbers` | signed in |
| GET | `/admin/police-numbers` | signed in |
| PATCH | `/admin/police-numbers/:id` | signed in |
| DELETE | `/admin/police-numbers/:id` | signed in |

## Reports of reviews and listings, admin review (3)

Code: `backend-node/src/routes/contentReports.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| POST | `/content-reports` | signed in |
| GET | `/admin/content-reports` | signed in |
| PATCH | `/admin/content-reports/:id` | signed in |

## Notifications (6)

Code: `backend-node/src/routes/notifications.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/notifications` | signed in |
| GET | `/notifications/unread-count` | signed in |
| PATCH | `/notifications/read-all` | signed in |
| PATCH | `/notifications/:notificationId/read` | signed in |
| DELETE | `/notifications/:notificationId` | signed in |
| POST | `/notifications/broadcast` | signed in |

## Support tickets (4)

Code: `backend-node/src/routes/support.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| POST | `/support/tickets` | anyone (more if signed in) |
| GET | `/support/tickets` | signed in |
| GET | `/support/tickets/:ticketId` | signed in |
| PATCH | `/support/tickets/:ticketId` | signed in |

## Admin: dashboard, activity list, reports (4)

Code: `backend-node/src/routes/admin/dashboard.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/admin/dashboard` | signed in |
| GET | `/admin/activities` | signed in |
| GET | `/admin/reports` | signed in |
| GET | `/admin/reports/export` | signed in |

## Admin: bus approvals, Excel import (3)

Code: `backend-node/src/routes/admin/buses.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/admin/bus-requests` | signed in |
| PATCH | `/admin/buses/:busId/status` | signed in |
| POST | `/admin/buses/import` | signed in |

## Admin: accounts (5)

Code: `backend-node/src/routes/admin/users.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/admin/users` | signed in |
| GET | `/admin/users/:userId` | signed in |
| POST | `/admin/users` | signed in |
| PATCH | `/admin/users/:userId` | signed in |
| DELETE | `/admin/users/:userId` | signed in |

## Admin: settings (2)

Code: `backend-node/src/routes/admin/settings.js`

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | `/admin/settings` | signed in |
| PATCH | `/admin/settings` | signed in |
