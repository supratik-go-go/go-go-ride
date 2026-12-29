# GO-GO Ride — Tasks & update checklist

Live: **https://go-goride.com** (API at `/api`, app download page at `/`) · Hostinger Cloud Startup, Node.js web app
Code: GitHub `supratik0000/go-go-ride` and `supratik-go-go/go-go-ride` (every push goes to both)

Tick a box by changing `- [ ]` to `- [x]`, then run `push-to-github.bat`.

---

## Google Play (from 2026-12-29)

Everything for Google Play is in `play-store/`; start with `play-store/1-STEPS.md`. Made by Claude: app v1.18 (`GO-GO-Ride.aab`), store texts, form answers, pictures, the delete-account page.

- [ ] **Owner, first: copy the signing key and `production-secrets.txt` off the D: pen drive** (it is failing; see "Now" below for the two paths). Without the key the app can never be updated again
- [x] Security review of the server and the app, holes closed and tested (2026-12-29); folders tidied
- [x] "Take a Photo" opens the camera on Android 11 and newer (it opened the gallery)
- [x] Android's "Alarms & reminders" page opens only when someone sets a bus alarm (it opened on the first start and again every day for people who said no)
- [x] Vulnerability scan of the code and all libraries (2026-12-29): very long texts can no longer stall the server, voice search is about 4 times lighter
- [ ] Owner: on GitHub (`supratik0000`) → the repo → Settings → Advanced Security → turn **Dependabot alerts** off and on again; the 4 alerts there are about versions we no longer use
- [ ] Owner: on the same page, **CodeQL analysis** → ⋯ → Disable, then Set up → Default: the 12 code warnings are from its only scan on 2026-12-11
- [x] v1.18 pushed to the live server (2026-12-29; Google opens https://go-goride.com/delete-account)
- [ ] Owner: Admin → Settings: real support phone and email. The app shows the sample number +91 98300 00000 as "GO-GO Ride Helpline", so users may be calling a stranger
- [ ] Owner: open the developer account (US$25, identity check takes days)
- [ ] Owner: 15 to 20 people with Gmail addresses for the 14-day test (at least 12 must stay)
- [ ] Owner: at "App signing" in Play Console, stop and send Claude a screenshot
- [ ] Owner: check Admin → Reported Posts every day or two once v1.18 is live

## App v1.17 (2026-12-26)

- [x] New Game page: Play Zone and Scoreboard tabs; Chess, Ludo, Call Break, 29 and Carrom each with Offline (computer), Online and Create room
- [x] Home: smaller "Hey, Traveller", "Quick Service" without ":-", My Favourite Bus with a blinking heart, "How To Use GO-GO Ride" without "Watch", the Bengali line highlighted, the two boxes under it have only the buttons "Add Bus Info" and "Add Bus Route Info", the whole section smaller, the ticket photo line is now an outlined button, no grey box in From/To, places suggested only after a letter is typed
- [x] Play Zone: smaller "Join a friend's room" box, "Play Online / With Other Online Players" instead of "Online / Any player", "Play" instead of "Offline", colourful game pictures
- [x] Daily News: a Share Market News section with prices (TradingView box) and market stories in both languages
- [x] Daily News: a picture beside each story (the paper's own small copy; text only when there is none)
- [x] Website go-goride.com: About, Contact, Terms and Privacy pages, robots.txt, sitemap.xml, llms.txt and facts for search engines and AI tools (Hostinger "AI readiness" was 36); no sample phone or email any more
- [x] My Bookings shows "Coming Soon" (someone with an open booking still sees the list, to cancel it)
- [x] Bus Details: no "Your trip" box and no red "not on the road" box (the green one stays while the bus is on the road)
- [x] Bus Details: no "0.0 km" at the stops or beside the times (the bus list has no distances); one time per stop, no "Leaves 03:37 AM"
- [x] Bus Details: smaller Contact for Booking / Add Alarm box
- [x] Search results: smaller "From → To" heading, no date line under it (the row of days stays), "Modify search" as an outlined blue button with a "Filters" button at the right end of its line (it was a small icon at the top)
- [x] Search results and Set Alarm show the bus name instead of the number (a search by number still shows the number, small)
- [x] Search results: Add Bus opens the same page as Add Bus Info on Home (`/add-bus`); no "Add your preferred bus" under it
- [x] Add Bus form: no "Ownership Proof" any more; a bus can be sent without a document (owners can still add one in My Buses > Documents)
- [x] Add Bus form: "Bus Owner Information" is now "Bus Booking Contact" with only the mobile number (shown to passengers) and the booking call times, above Bus & Ticket Photos
- [x] Add Bus form: Bus Type and Bus Category are buttons under their own heading, no drop-downs
- [x] Add Bus form: the box on top is small, only the bus picture and "All buses are verified before being listed on GO-GO Ride"
- [x] Add Bus Info: the second choice is "Upload Ticket Photo" only, no bus photo there (the bus form still takes one)
- [x] Emergency Call List: 112 is a normal row like Police and Fire, no red box; Local police comes first, with a Bengali line under it; the SOS set-up box is gone (it stays on Home as 1 Click Help)
- [x] SOS 1 Click Help: smaller SOS button, no Call 112 button, the contact form opens only on "Add contact"
- [x] The 23 left-out buses (5,867 became 5,890)
- [x] Owner: tried v1.17 on a real phone (2026-12-27): works well
- [x] Owner: hPanel > AI readiness > Scan again: 92 on 2026-12-27 (was 36). Left: real phone, email and address in Admin > Settings; links to social pages if there are any

## New bus list (2026-12-26)

- The Excel `bus-import-template-25-12-26-updated.xlsx` (5,890 rows) replaced the 1,092 old buses on 2026-12-26: 5,867 buses, 1,431 of them "Time not known"; the 23 left-out rows were added the same night (4 have times): 5,890 buses
- [x] Release app v1.16 with the server change (2026-12-26; the import checks for it)
- [x] Backup of all old bus data (12 tables ending in `_backup_2026_12_26`, all counts equal) and import of the new buses, done by the live server itself on 2026-12-26. If something is wrong: `undo-2026-12-26.sql` in `backend-node\data\bus-import-2026-12-26\`
- [ ] Owner: fill in the times in `buses-without-times-2026-12-26.xlsx` (yellow cells) and import it in Admin → Buses → Import
- [ ] Owner: look through `buses-to-check-2026-12-26.xlsx` (buses left out, and times that were out of order)
- [ ] When the new list has been fine for a few weeks: delete the `..._backup_2026_12_26` tables

## Now — owner

- [ ] Admin → Settings → General Settings: put in your real helpline number and email. The live app still shows the sample ones to users (Emergency Call List, Help & Support, Forgot password), seen 2026-12-26
- [ ] Admin panel → Local Vehicles: set the right Type (Toto/Auto, Car, Tourist Bus) for listings made before v1.7 — they all start as Car
- [ ] Test the app on a real phone and note problems:
  - [ ] Search Howrah Station → Esplanade, open bus S12
  - [ ] Set an alarm (allow notifications) — does it save and ring?
  - [ ] Phone back button: goes back one screen, closes the app from Home
  - [ ] Nearby Bus Stops with location allowed
  - [ ] Anything cut off, overlapping, slow or confusing
- [ ] Back up the app signing key to USB / Google Drive (NOT GitHub):
  `go-go-ride apk\android\keystore\` and `go-go-ride apk\android\keystore.properties`
- [ ] Back up `deploy-hostinger-cloud\production-secrets.txt` the same way
- [ ] **Make both GitHub repos Private** (they are public, checked 2026-12-29): github.com → the repo → Settings → bottom of the page → Change visibility → Make private. Old versions of the notes hold the owner's own number. Hostinger keeps deploying if its GitHub connection has access; check https://go-goride.com/api/health after the next push
- [x] Demo accounts blocked on the live server (2026-11-25); deleted at the MySQL switch
- [x] Live server moved to MySQL (2026-11-25): demo data removed, 1,092 buses from the Excel file loaded
- [ ] Owner: sign in with your own number and your password, check it works, then delete `backend-node\data\YOUR-TEMPORARY-PASSWORD.txt`
- [ ] Change the MySQL password in hPanel → Databases (it was written in a chat), then update `MYSQL_PASSWORD` in Environment variables and in `production-secrets.txt`
- [ ] Local Vehicle has no listings now (the 4 were demo): add real drivers (from v1.15: Admin → Local Vehicles → Add Driver, with their places, PIN codes and photos), or ask drivers to list themselves
- [ ] Morning quotes (from v1.15): add the festivals whose date changes every year in Admin → Morning Quotes → Add Quote, kind Festival, with this year's date: Saraswati Puja, Dol / Holi, Poila Boishakh, Rabindra Jayanti, Eid, Rath Yatra, Durga Puja (Shubho Bijoya), Lakshmi Puja, Kali Puja / Diwali, Bhai Phonta. Fixed-date days (New Year, Republic Day, 21 February, Independence Day, Christmas and others) are already in, every year
- [ ] Check the 51 buses in `Downloads\bus-import-check-list.xlsx` (15 were not loaded); fix them in Excel and import again from Admin → Buses → Import
- [ ] Keep the old SQLite file `gogoride-data/gogoride.db` on Hostinger as a backup for a few weeks; don't delete it yet

## Hostinger setup — owner

Auto-deploy is connected to `supratik-go-go/go-go-ride`, branch **main**, root directory **backend-node**. Every push goes live, so only push finished work.

**Never delete the website in hPanel.** Deleting it also deletes `gogoride-data` (uploaded photos and documents, and the old SQLite backup). The live database is MySQL in hPanel → Databases since 2026-11-25.

- [ ] Change `CRON_KEY` in hPanel → Environment variables (the old value appeared in a screenshot). Low risk.
- [ ] Delete the leftover `gogoride-data-empty` folder in File Manager

## Decisions — owner

- [x] Google Play Store: yes (2026-12-29), see "Google Play" at the top
- [ ] iPhone launch: the project is ready, see `go-go-ride apk\IOS.md`. Needs a Mac and an Apple Developer account (US$99 per year)
- [x] OTP: decided 2026-11-28: no phone of the owner's may be involved and it must be free, so Forgot password sends a code by **email** (v1.13). An SMS OTP to the user's number always costs the sender (receiving is free in India), so it would need a paid SMS company; Truecaller (free missed-call check) is the option if many users have no email. The v1.12 SMS check (user texts the owner's phone) stays built but switched off

## Track Live map (2026-12-11)

- "Map not available for this route" came from the stops: only 17 of 701 had a map location. Claude looked up the rest on OpenStreetMap and kept only places that fit the bus times to the stops next to them
- [ ] Owner: run `docs/bus-stops/stop-locations-2026-12-11.sql` in hPanel → Databases → phpMyAdmin → SQL (paste all, press Go). It adds 382 stop locations and never changes one an admin set. Safe to run twice. Works for v1.14 phones right away
- [ ] Owner or admins: add the stops OpenStreetMap doesn't know, busiest first, from `docs/bus-stops/stop-locations-to-check.md` (Mechogram, Goura and Sultannagar are on almost 500 buses): Admin → Bus Stops → Edit → click the place on the map → Save
- Came with app v1.15 (released 2026-12-11; test it on a phone): Bus Details, Track Live and Set Alarm follow the searched direction (Howrah → Chandrakona Town lists Howrah first); Bus Details marks where the bus should be now (green on the road, red not running); Track Live moves the bus dot between the nearest stops that are on the map; the orange "Your trip" chip and the "Next: 06:27 AM" chip are gone from the search results, and View Details sits on the line of the three times (owner: they took too much space on a phone); a known fare shows under the rating. Local Vehicle (owner's design): a green "Book my TOTO / CAR / TOURIST BUS" box with REGISTER NOW for each type, search by Area or Driver Name (or by voice with the mic) and PIN Code with a red Search button, all in a tighter, smarter look; the "Drive a toto... Join" box and the Verified / 4★ filters are gone. Service areas (owner's plan): a Toto/Auto driver lists the places and PIN codes they serve, a Car driver localities, bus stops or districts, a Tourist Bus its districts; passengers find them by any of those (and by vehicle number), with nearby PIN codes shown when nobody is in the exact one. Drivers add up to 4 photos. Admins have Add Driver and Edit in Admin → Local Vehicles. Ratings come after the ride: after an alarm or Track Live (bus) or Call Driver (toto, car, tourist bus) the app asks "How was your ride?" with stars out of 5 and optional feedback; the rating shows on the cards ("4.7/5"), the feedback on Details, best rated first. Morning quote: every phone shows a good-morning quote at 5 AM (Bengali and English take turns; festivals and special days on their date), silently, and tapping it opens the quote with a WhatsApp share; it can be turned off in Settings → Notifications; admins keep the list in Admin → Morning Quotes. Four new database tables, added on their own when the server starts
- Real GPS (a phone on the bus sending its position) is not built; everything is worked out from the timetable
- Came with app v1.15 build 17 (a patch of v1.15, same name, released 2026-12-11; phones on build 16 get the update popup): smaller bus result cards (no "Bus route" word, no "Schedules shown for" box, smaller Add Bus button); Add Bus on the results opens the bus form directly, with an optional Bus & Ticket Photos part (Bus Photo and Bus Ticket: Take a Photo or From Gallery). The photos show in Admin → Ticket & Bus Photos with the bus they came with, and a link to Bus Requests. A new `kind` column on `ticket_photos`, added on its own when the server starts
- [ ] Owner: on a phone, add a test bus with a bus photo and a ticket photo, then check both in Admin → Ticket & Bus Photos and delete the test bus in Bus Requests

## App v1.14 — staying signed in (2026-12-06)

- People were signed out the next day. Cause: Hostinger stops the idle server; the first call of the morning got "starting" (503) and the app took that as signed out. Not related to email (email has been required since v1.13). Fixed on the server (calls wait for the database while it wakes) and in the app (only a sign-in the server rejects signs out)
- [ ] Owner: after updating, stay signed in overnight and check the app is still signed in the next morning
- Search with only "To" filled in showed every bus; now only buses that stop there. "Only one bus" for a place is usually two stop names for one place: join them with Same place (e.g. Chandrakona into Chandrakona Town)
- Home: "Use my location" (target) moved to the left of From, in place of the blue pin; more space between From and To so the swap button no longer covers the icons (rebuilt as 1.14, versionCode 15)
- [x] Owner ran `docs/bus-stops/join-stops-2026-12-07.sql` in phpMyAdmin on 2026-12-07 (Sultan Nagar, Kharagpur, Bisnupur, Chandrakona, Howrah Station, Bankura, Khargapur ST joined into the names the owner chose; old names still find them). Checked live: 701 stops
- Home: "From" / "To" beside the boxes ("Enter Start Point" / "Enter End Point"), a "Quick Service :-" heading, a new box (আপনার দেওয়া তথ্য সাহায্য করবে হাজারো যাত্রীকে।, Missing Bus Info.. / Missing Bus Route Info.. with green + Add, Just Upload your Ticket photo); the Local Vehicle section removed from Home (the bottom tab stays)
- Bus Details: the bus name in the badge and its number as a number plate under the route (nothing when it has none); the six-square facts box and the owner notice removed; "+ Add Alarm" (red bell, এখন যাত্রা হবে নিশ্চিন্তে) in the contact card; a "ভায়া :-" box with every stop on the way; User Rating moved under it

## App v1.13 — Forgot password by email (2026-11-28)

- [ ] Owner: set up the mailbox that sends the codes, then add `SMTP_HOST`, `SMTP_PORT` (465), `SMTP_USER`, `SMTP_PASSWORD` in hPanel (Claude gives the steps: a go-goride.com mailbox from hPanel > Emails if the plan has one, else a Gmail with 2-Step Verification and an app password). `/api/health` then shows `"mail":"ok"`
- [ ] Owner: test on a phone: Forgot password with your number and with your email (your account needs an email: Profile > Edit)
- [ ] Owner, once the mailbox works: confirm your own email in Profile > Edit (Confirm your email card). Forgot password only sends codes to a confirmed email
- [ ] Decide: should "Add your email" after login go straight on to confirming it? (Today the person confirms later in Edit Profile.)

1. Recent Searches showed "Anywhere -> Anywhere": stop names are now kept, repeats move to the top, old empty entries are removed
2. Bus Details: the phone icon calls too, not only the number
3. Bus Details: Book Seat removed (seat booking not needed for now); Track Live fills the bar
4. Search results: the bus route (grey, "BUS ROUTE") and the passenger's own trip (orange chip, "YOUR TRIP") look different
5. Search results: Approx. Departure, Approx. Arrival, Approx. Duration
6. Email is required: at Create Account, in Edit Profile, and anyone without one adds it after logging in (or when opening the app) before going on
7. Fixes from the security and code review (2026-11-28, notes in the git-ignored `private/` folder): only an admin picks a ride's driver (any user's phone and email could be read), public bus pages hide who added the bus, emails are confirmed with a code before Forgot password uses them (`POST /users/me/email/code`, `/users/me/email/confirm`, column `users.email_confirmed_at`, table `email_codes`), reset codes capped per hour and day and each guess counted first, 10 wrong passwords per account per 15 minutes, the photo address can only be removed (old photos deleted on replace, uploads 30 an hour), game rooms locked while they change (points were sometimes counted twice), a typed stop name prefers the exact name and the busiest stop, the stop page reads its buses in 2 queries
8. Home: the app version (e.g. v1.13) shows next to the notification bell
9. Same place: Admin > Bus Stops > "Same place as..." joins two names for one place (Chandrakona into Chandrakona Town); the joined name stays as an other name for search, voice search and the Excel import
- [ ] Owner: go through `docs/bus-stops/stop-pairs-to-check.md` (39 possible pairs) and join the ones that are really one place

## App v1.12 — mobile number check by SMS (2026-11-27)

- [ ] (Switched off by the owner's choice, kept for later) SMS phone: own phone or a second SIM: install "SMS Gateway for Android", allow SMS, switch on Cloud Server and go Online, battery saving off for the app, RCS chats off in Google Messages (RCS messages never reach the app). Then in hPanel add `SMS_GATEWAY_USER`, `SMS_GATEWAY_PASSWORD` (from the app's Cloud Server section) and `SMS_RECEIVE_NUMBER` (that SIM's number), save and redeploy. `/api/health` then shows `"sms":"ok"`; test with Forgot password on a phone
- [ ] Owner: set up Google sign-in (free): Google Cloud project "GO-GO Ride", Google Auth Platform branding + audience External, published; an Android client (package `com.gogoride.app`, SHA-1 of the release key `96:15:D2:5A:25:46:0C:B9:56:B8:68:02:46:81:97:00:74:FA:80:A4`) and a Web application client; put the Web client ID in hPanel as `GOOGLE_CLIENT_ID`. If the app later goes to Google Play with Play App Signing, add Play's SHA-1 too
- [ ] Owner: test v1.12 on a phone (sign-up, Forgot password, Settings > Change Password, the SMS app opens with the message filled in, Continue with Google, Settings > Mobile Number)
- Also in v1.12: Continue with Google on the opening screen and Login, no mobile number needed (owner's choice); the number can be added later in Settings > Mobile Number. A Gmail already on a phone account is refused (sign in with the number)
- Also in v1.12: the opening screen's Bus / Car / Auto / Bike icons are pictures only (they used to open the app without signing in); "Guest Login" now reads "As A Guest"

## App v1.9 and v1.11 — the owner's changes (2026-11-25)

v1.9 released 2026-11-25 (1, 6, 7, 8 and the search-card fixes). v1.10 and v1.11 combined into v1.11 (2, 4, 5, 9).

- [ ] Owner: test both on a real phone (voice search in all three languages, ticket photo with the camera, Allow location)
- [ ] Second names (other spellings, Bengali / Hindi) for busy stops help voice search. Admin editing comes with phase B #9; until then send Claude a list (stop -> other names)

1. Home search box 20% shorter (same layout, tighter spacing)
2. Add Bus Info: choose "Manually" (today's form) or "Upload your ticket photo" (camera or gallery, note, Submit ticket); new admin page "Ticket photos"
3. (no change 3)
4. Emergency Call List: a search box over every number; a "Local police" section; signed-in users add their local police station, shown after an admin approves it
5. Voice search: microphone inside the orange Search Buses button, sound-wave bars while listening; English, Hindi and Bengali ("X to Y", "X থেকে Y", "X से Y" fill From and To; the server matches Bengali/Hindi spellings to stop names)
6. Add Bus Information: Bus Number optional, Bus Name required instead (owner and admin forms too)
7. Live Location: "Allow location" goes straight to Android's permission popup, the phone's Location switch, or the app's permission page; no instruction screen; "While using the app" only
8. Home: remove Popular Routes; add Recent Search (today / yesterday cards, repeat or remove, View All); guests keep theirs on the phone
9. Forgot password with the account's own number proved by SMS; new password + confirm (finished in v1.12, see above)
- Also: search card shows the bus name when there is no bus number, and hides "₹0" when the fare is not known
- Also: update `express-rate-limit` to 8.7.5 (Hostinger security warning, moderate)

## Development backlog — Claude

- [ ] Merge the request-checking code into one module: `validate.js`, `pyfields.js`, `pyvalidate.js`, `pydantic.js` and `adminFields.js` in `src/validation` (about 1,000 lines). `node tests/api-check.mjs` guards every message
- [x] Split the largest route files (2026-12-29: 16 files became 28, one per job; `routes/buses.js` is the longest left)
- [ ] Serve the API at `/api/v1` as well as `/api` (installed phones keep using `/api`)
- [ ] Fix whatever the phone test finds
- [x] Play Store release: signed app bundle (.aab), listing text, screenshots, data-safety answers (2026-12-29, `play-store/`)
- [ ] Computer players for empty seats, so Call Break and 29 can start without 4 people online
- [ ] Bengali language for the whole app (owner to decide how much)
- [ ] How to Use video: owner to record it, then set `VIDEO_URL` in `go-go-ride apk/src/pages/passenger/HowToUse.jsx`
- [ ] Hold the app's first release of a new game until phones have updated: an old app opening a new game's friend code will fail
- [ ] Check the server alarm scheduler: Hostinger stops idle apps, so background timers can miss their time. Phone reminders are not affected
- [ ] When the app is live on Google Play: in the APK version, send the update popup to the Play listing instead of the APK download (the Play version has no popup)
- [ ] Bus Details: a one-word bus name of 8 letters or more breaks in the blue badge on a narrow phone ("LALPARU / L")
- [ ] Running Car shows "Live" when only past rides exist — count future rides only
- [ ] Review phase 3 (the phone app) and phase 4 (look and ease of use); phases 1-2 are in `private/`, and their nice-to-have items are still open there
- [ ] Owners cannot resubmit a rejected bus — move it back to "Under review" when edited
- [ ] Local cars deactivated by an admin disappear from the admin list — show them with a filter
- [ ] Broadcast notifications share one "read" flag for all users — make read state per user
- [ ] Push notifications (Firebase) for bus approvals / booking updates when the app is closed

## Routine — owner

- [ ] Weekly: hPanel → Databases → phpMyAdmin → the database → **Export** → Go (this is the live data since 2026-11-25; the old `gogoride.db` file is **not** updated any more). Keep the file private
- [ ] Monthly: hPanel → File Manager → `gogoride-data/uploads` → Download (people's photos)

---

## How to ship an update

Hostinger deploys automatically from GitHub (`main` branch, folder `backend-node`) on every push. After each deploy, check https://go-goride.com/api/stats still shows your users.

**Backend change** (`backend-node/`):
1. Make the change and test locally.
2. `push-to-github.bat` → describe the change. Hostinger rebuilds and restarts the API by itself (1–3 minutes).
3. Check https://go-goride.com/api/health. Live data (MySQL and `~/gogoride-data`) is never touched.

**App change** (`go-go-ride apk/`): double-click **`release-app.bat`**. It asks for the new version number and one line for users, builds the APK (15–25 minutes), then publishes when you type YES. If the build fails, run it again: it reuses the same version.

What it does, if you ever need to do it by hand:
1. Raise `versionCode` (+1) and `versionName` in `go-go-ride apk\android\app\build.gradle` — phones only accept an update with a higher versionCode.
   Use the same numbers for iPhone in Xcode (General tab) when that version is released.
2. `"go-go-ride apk\build-apk.bat" https://go-goride.com/api` — builds the signed APK and puts it on the download page.
3. Put one line for users in `go-go-ride apk\release-notes.txt`. It appears in the update popup.
4. `push-to-github.bat` → the new APK goes live on go-goride.com, and phones show the update popup next time the app opens.

Manual fallback (if auto-deploy is ever off): `deploy-hostinger-cloud\make-api-package.bat`, then hPanel → the app → Settings & Redeploy → upload `gogoride-api.zip`.

## How to roll back

Every `push-to-github.bat` saves a restore point. If an update goes wrong, run `rollback.bat`, pick a restore point, and type YES.

- **Server:** goes back as soon as the push is deployed.
- **Phone app:** Android can't install a lower version over a higher one, so the old code is built as a new, higher version. Phones get it through the update popup.
- **Data:** users, bookings and other live data are never changed.
- If auto-deploy isn't connected, upload `gogoride-api.zip` afterwards, as in the manual fallback above.

## Done

- [x] App v1.8 + clean-up: crash screen on every screen, server crash logging, 727 automatic server checks (`node scripts/api-check.mjs`), API list in `docs/API.md`, architecture guide in `README.md`, old website copy / Python server / VPS kit removed, dead code removed, `start-gogo-ride.bat` now runs the Node server, `release-app.bat` for one-click releases
- [x] Website + Android app built from the design PDF (React + Vite + Capacitor)
- [x] Node.js backend for Hostinger Cloud Startup (688/688 checks identical to the Python backend)
- [x] Privacy: bus owners' phone/email/documents hidden from the public
- [x] Admin protection: only a super admin can change admin accounts
- [x] Deployed to https://go-goride.com with app download page (2026-10-18)
- [x] Signed release APK v1.0
- [x] Code on two GitHub accounts
- [x] Repo ready for Hostinger auto-deploy (APK + download page committed)
- [x] App v1.1: Guest Login / Create Account on the first screen, Via stop in bus search, bottom bar now Home · Local Cars · Game · Daily News · Profile (Running Car stays on the Home screen), "Service Coming Soon.." in place of not-found messages
- [x] Add Bus Information / Add Route Information for any signed-in user, checked by admins in Bus Requests / Route Requests
- [x] App v1.7: Local Vehicle with Toto/Auto, Car and Tourist Bus categories (Home section and bottom tab), Running Car banner removed from Home, green Live sign on the Live Location Track tile
- [x] App v1.6: bus import from Excel for admins, app version on Profile and login, Server settings hidden unless the phone really uses a different server
- [x] App v1.5: new Home tiles (Emergency, SOS, Live Location, My Bus, How to Use), date badge, dark theme, Settings menu, server settings hidden from users
- [x] App v1.4: online Ludo, Call Break, 29 and Carrom; Ping Ball score game
- [x] Hostinger auto-deploy from GitHub (2026-11-03)
- [x] App v1.3: online chess with other users, friend codes, points leaderboard
- [x] App v1.2: iOS project prepared (not built yet), Delete account in Settings, privacy policy at https://go-goride.com/privacy, update popup, rollback.bat, Daily News in English and Bengali (national, international, West Bengal)
