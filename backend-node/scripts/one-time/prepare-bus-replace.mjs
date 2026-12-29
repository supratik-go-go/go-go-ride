#!/usr/bin/env node
// Replaces every approved bus on the live server with the buses of the owner's big Excel (Buses and
// Stops tabs). The live MySQL can't be reached from this PC and the sheet is too big for the app's
// import page (5 MB), so this writes files for hPanel > phpMyAdmin > Import, in this order:
//   1-backup-<date>.sql       copies the bus tables, and what users saved about buses, into tables
//                             named <table>_backup_<date>; changes nothing else
//   2-new-buses-<date>.sql.gz checks the backup, then swaps the buses in one step (all or nothing)
//   undo-<date>.sql           only if something is wrong: takes the new buses out, puts the old back
// and import-notes.json: the buses not imported, without times, or with a note, for the owner's list.
//
//   node scripts/one-time/prepare-bus-replace.mjs <file.xlsx> <out folder> <YYYY-MM-DD>
//
// Reads the stops from the database in MYSQL_ENV_FILE / MYSQL_DATABASE, which must be a local copy of
// the live one (same stop ids). Nothing is written to that database.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import mysql from 'mysql2'
import { all, close } from '../../src/db.js'
import { planImport, readSheet } from '../../src/services/busImport.js'

const [file, outDir, date] = process.argv.slice(2)
if (!file || !outDir || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) {
  console.error('Use: node scripts/one-time/prepare-bus-replace.mjs <file.xlsx> <out folder> <YYYY-MM-DD>')
  process.exit(1)
}

const under = date.replaceAll('-', '_')
const short = date.slice(2).replaceAll('-', '')
const backup = (table) => `${table}_backup_${under}`
// New ids are made from the date and a counter, so the undo file can find them again.
const [BUS, STOP, TIME] = [`b${short}x`, `p${short}x`, `s${short}x`]
const esc = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : mysql.escape(v))
const minutes = (hhmm) => (hhmm === null ? null : Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5)))

/** INSERTs of a few hundred kB at most; `rows` are arrays of values. */
function inserts(table, columns, rows, size = 2000) {
  const out = []
  for (let i = 0; i < rows.length; i += size) {
    out.push(`INSERT INTO ${table} (${columns}) VALUES\n${rows.slice(i, i + size).map((r) => `(${r.map(esc).join(',')})`).join(',\n')};`)
  }
  return out.join('\n')
}

// Bus tables, then everything of the users that points at a bus and goes when the bus goes.
const TABLES = ['bus_stops', 'buses', 'bus_trips', 'bus_timetable', 'bus_off_days', 'bus_documents', 'alarms', 'reviews', 'rides_taken', 'favorites', 'bookings', 'ticket_photos']

// ---------------------------------------------------------------- 1. backup

const backupSql = `-- GO-GO Ride: backup of the bus tables, ${date}.
-- phpMyAdmin > the GO-GO Ride database > Import > this file. It only makes copies; the app is not touched.
-- Running it twice stops with "already exists": the first backup is never overwritten.
SET NAMES utf8mb4;
${TABLES.map((t) => `CREATE TABLE ${backup(t)} LIKE ${t};`).join('\n')}
START TRANSACTION;
${TABLES.map((t) => `INSERT INTO ${backup(t)} SELECT * FROM ${t};`).join('\n')}
COMMIT;
-- Both numbers must be the same on every line.
${TABLES.map((t) => `SELECT '${t}' AS table_name, (SELECT COUNT(*) FROM ${t}) AS live_rows, (SELECT COUNT(*) FROM ${backup(t)}) AS backup_rows`).join('\nUNION ALL ')};
`

// ---------------------------------------------------------------- 2. the new buses

const sheet = await readSheet(fs.readFileSync(file))
if (!sheet.trips) throw new Error('This is not the sheet with Buses and Stops tabs')
const plan = await planImport(sheet)
const knownStops = new Map((await all('SELECT id, name FROM bus_stops')).map((s) => [s.id, s.name]))
await close()

const stopNumber = new Map()
const stops = []
const buses = []
const trips = []
const times = []
for (const p of plan) {
  if (p.errors.length) continue
  const bus = buses.length + 1
  buses.push([bus, p.busNumber, p.busName, p.ac ? 1 : 0, p.category, p.operator, p.seats, p.fare, p.contact, p.callFrom, p.callUntil, p.days.join(',')])
  p.trips.forEach((t, i) => {
    const trip = trips.length + 1
    trips.push([trip, bus, i + 1])
    t.stops.forEach((s, n) => {
      const k = s.stopId ?? `new:${s.name.toLowerCase()}`
      if (!stopNumber.has(k)) {
        stopNumber.set(k, stops.length + 1)
        stops.push([stops.length + 1, s.name, s.stopId && knownStops.has(s.stopId) ? s.stopId : null])
      }
      times.push([trip, n + 1, stopNumber.get(k), minutes(s.arrival), minutes(s.departure), s.estimated ? 1 : 0, s.distanceKm])
    })
  })
}

const check = (what, condition) => `INSERT INTO zz_check SELECT ${esc(what)}, ${condition};`
const importSql = `-- GO-GO Ride: ${buses.length} buses from the owner's Excel in place of the old ones, ${date}.
-- Run 1-backup-${date}.sql first. phpMyAdmin > the GO-GO Ride database > Import > this file.
-- If any check fails it stops with an error and the buses in the app stay as they were.
SET NAMES utf8mb4;
DROP TABLE IF EXISTS zz_check, zz_new_time, zz_new_trip, zz_new_bus, zz_new_stop;
CREATE TABLE zz_check (what VARCHAR(100) NOT NULL, ok TINYINT NOT NULL, CONSTRAINT zz_must_be_ok CHECK (ok = 1)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
${check('the server update that allows unknown times is live', "(SELECT COUNT(*) = 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bus_timetable' AND column_name = 'departure_time' AND is_nullable = 'YES')")}
${check('every old bus is in the backup', `(SELECT COUNT(*) = 0 FROM buses b LEFT JOIN ${backup('buses')} k ON k.id = b.id WHERE b.status = 'APPROVED' AND k.id IS NULL)`)}
${check('every old time is in the backup', `(SELECT COUNT(*) = 0 FROM bus_timetable t LEFT JOIN ${backup('bus_timetable')} k ON k.id = t.id JOIN buses b ON b.id = t.bus_id WHERE b.status = 'APPROVED' AND k.id IS NULL)`)}
${check('these buses are not in the app yet', `(SELECT COUNT(*) = 0 FROM buses WHERE id LIKE '${BUS}%')`)}

CREATE TABLE zz_new_stop (n INT NOT NULL PRIMARY KEY, name VARCHAR(190) NOT NULL, stop_id VARCHAR(32) NULL, KEY (name)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE zz_new_bus (n INT NOT NULL PRIMARY KEY, bus_number VARCHAR(64) NULL, bus_name VARCHAR(190) NULL, is_ac TINYINT NOT NULL, category VARCHAR(20) NOT NULL, operator VARCHAR(190) NULL, total_seats INT NOT NULL, fare DECIMAL(10,2) NULL, contact_number VARCHAR(64) NULL, call_from TIME NOT NULL, call_until TIME NOT NULL, runs_on VARCHAR(40) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE zz_new_trip (n INT NOT NULL PRIMARY KEY, bus INT NOT NULL, trip_number INT NOT NULL) ENGINE=InnoDB;
CREATE TABLE zz_new_time (trip INT NOT NULL, stop_order INT NOT NULL, stop INT NOT NULL, arrives INT NULL, leaves INT NULL, is_estimated TINYINT NOT NULL, km DOUBLE NOT NULL, PRIMARY KEY (trip, stop_order)) ENGINE=InnoDB;
${inserts('zz_new_stop', 'n, name, stop_id', stops)}
${inserts('zz_new_bus', 'n, bus_number, bus_name, is_ac, category, operator, total_seats, fare, contact_number, call_from, call_until, runs_on', buses)}
${inserts('zz_new_trip', 'n, bus, trip_number', trips)}
${inserts('zz_new_time', 'trip, stop_order, stop, arrives, leaves, is_estimated, km', times)}
${check('the whole file arrived', `(SELECT COUNT(*) FROM zz_new_stop) = ${stops.length} AND (SELECT COUNT(*) FROM zz_new_bus) = ${buses.length} AND (SELECT COUNT(*) FROM zz_new_trip) = ${trips.length} AND (SELECT COUNT(*) FROM zz_new_time) = ${times.length}`)}

SET @now = CONVERT_TZ(UTC_TIMESTAMP(3), '+00:00', '+05:30');
SET @owner = (SELECT id FROM users WHERE role = 'SUPER_ADMIN' ORDER BY created_at, id LIMIT 1);
${check('the super admin account was found', '@owner IS NOT NULL')}

START TRANSACTION;
-- Old buses out, with their trips, times, alarms, ratings and rides (all in the backup). Buses that
-- wait for review stay.
UPDATE bookings k JOIN buses b ON b.id = k.bus_id SET k.bus_id = NULL, k.trip_id = NULL WHERE b.status = 'APPROVED';
DELETE f FROM favorites f JOIN buses b ON b.id = f.item_id WHERE f.item_type = 'BUS' AND b.status = 'APPROVED';
DELETE FROM buses WHERE status = 'APPROVED';

-- Stops: the ones the app already has are used again, the rest are added.
UPDATE zz_new_stop z LEFT JOIN bus_stops s ON s.id = z.stop_id SET z.stop_id = NULL WHERE z.stop_id IS NOT NULL AND s.id IS NULL;
UPDATE zz_new_stop z JOIN bus_stops s ON s.name = z.name SET z.stop_id = s.id WHERE z.stop_id IS NULL;
INSERT INTO bus_stops (id, name, city, status, created_at, updated_at) SELECT CONCAT('${STOP}', LPAD(n, 5, '0')), name, 'Kolkata', 'ACTIVE', @now, @now FROM zz_new_stop WHERE stop_id IS NULL;
UPDATE zz_new_stop SET stop_id = CONCAT('${STOP}', LPAD(n, 5, '0')) WHERE stop_id IS NULL;
UPDATE bus_stops s JOIN zz_new_stop z ON z.stop_id = s.id SET s.status = 'ACTIVE', s.updated_at = @now WHERE s.status <> 'ACTIVE';

-- A number a waiting bus already has can't be used twice.
UPDATE zz_new_bus z JOIN buses b ON b.bus_number = z.bus_number SET z.bus_number = NULL;
INSERT INTO buses (id, bus_number, bus_name, owner_id, is_ac, category, operator, total_seats, fare, contact_number, call_from, call_until, runs_on, status, submitted_at, reviewed_at, reviewed_by, created_at, updated_at)
SELECT CONCAT('${BUS}', LPAD(n, 5, '0')), bus_number, bus_name, @owner, is_ac, category, operator, total_seats, fare, contact_number, call_from, call_until, runs_on, 'APPROVED', @now, @now, @owner, @now, @now FROM zz_new_bus ORDER BY n;
INSERT INTO bus_trips (id, bus_id, trip_number, from_stop_id, to_stop_id, departs_at, is_active, created_at, updated_at)
SELECT CONCAT(IF(t.trip_number = 1, 't_', CONCAT('t', t.trip_number, '_')), '${BUS}', LPAD(t.bus, 5, '0')), CONCAT('${BUS}', LPAD(t.bus, 5, '0')), t.trip_number, a.stop_id, z.stop_id, SEC_TO_TIME(f.leaves * 60), 1, @now, @now
FROM zz_new_trip t
JOIN zz_new_time f ON f.trip = t.n AND f.stop_order = 1 JOIN zz_new_stop a ON a.n = f.stop
JOIN (SELECT trip, MAX(stop_order) AS stop_order FROM zz_new_time GROUP BY trip) e ON e.trip = t.n
JOIN zz_new_time l ON l.trip = t.n AND l.stop_order = e.stop_order JOIN zz_new_stop z ON z.n = l.stop;
INSERT INTO bus_timetable (id, trip_id, bus_id, stop_id, stop_order, arrival_time, departure_time, is_estimated, distance_from_start_km)
SELECT CONCAT('${TIME}', LPAD(m.trip, 5, '0'), '_', m.stop_order), CONCAT(IF(t.trip_number = 1, 't_', CONCAT('t', t.trip_number, '_')), '${BUS}', LPAD(t.bus, 5, '0')), CONCAT('${BUS}', LPAD(t.bus, 5, '0')), s.stop_id, m.stop_order, SEC_TO_TIME(m.arrives * 60), SEC_TO_TIME(m.leaves * 60), m.is_estimated, m.km
FROM zz_new_time m JOIN zz_new_trip t ON t.n = m.trip JOIN zz_new_stop s ON s.n = m.stop;
INSERT INTO activity_log (id, done_by, action, item_type, message, created_at) VALUES ('a${short}xbuses', @owner, 'BUSES_IMPORTED', 'BUS', 'All buses replaced from Excel: ${buses.length} buses', @now) ON DUPLICATE KEY UPDATE created_at = @now;
${check('all buses, trips and times are in', `(SELECT COUNT(*) FROM buses WHERE id LIKE '${BUS}%') = ${buses.length} AND (SELECT COUNT(*) FROM bus_trips WHERE bus_id LIKE '${BUS}%') = ${trips.length} AND (SELECT COUNT(*) FROM bus_timetable WHERE bus_id LIKE '${BUS}%') = ${times.length}`)}
COMMIT;

DROP TABLE zz_check, zz_new_time, zz_new_trip, zz_new_bus, zz_new_stop;
SELECT (SELECT COUNT(*) FROM buses WHERE status = 'APPROVED') AS buses_in_the_app, (SELECT COUNT(*) FROM bus_trips) AS trips, (SELECT COUNT(*) FROM bus_timetable) AS stop_times, (SELECT COUNT(*) FROM bus_stops) AS stops;
`

// ---------------------------------------------------------------- undo

const undoSql = `-- GO-GO Ride: UNDO of the ${date} bus import. Only run this if the new buses must go.
-- Takes the new buses out and puts back everything from the backup of ${date}.
SET NAMES utf8mb4;
DROP TABLE IF EXISTS zz_check;
CREATE TABLE zz_check (what VARCHAR(100) NOT NULL, ok TINYINT NOT NULL, CONSTRAINT zz_must_be_ok CHECK (ok = 1)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
${check('the backup holds buses', `(SELECT COUNT(*) > 0 FROM ${backup('buses')})`)}
START TRANSACTION;
DELETE f FROM favorites f WHERE f.item_type = 'BUS' AND f.item_id LIKE '${BUS}%';
UPDATE bookings SET bus_id = NULL, trip_id = NULL WHERE bus_id LIKE '${BUS}%';
DELETE FROM buses WHERE id LIKE '${BUS}%';
UPDATE bus_stops s JOIN ${backup('bus_stops')} k ON k.id = s.id SET s.status = k.status, s.updated_at = k.updated_at WHERE s.status <> k.status;
INSERT INTO bus_stops SELECT * FROM ${backup('bus_stops')} k WHERE NOT EXISTS (SELECT 1 FROM bus_stops s WHERE s.id = k.id OR (s.name = k.name AND s.city = k.city));
${['buses', 'bus_trips', 'bus_timetable', 'bus_off_days', 'bus_documents']
  .map((t) => `INSERT INTO ${t} SELECT * FROM ${backup(t)} k WHERE NOT EXISTS (SELECT 1 FROM ${t} x WHERE x.id = k.id)${t === 'buses' ? '' : ' AND EXISTS (SELECT 1 FROM buses b WHERE b.id = k.bus_id)'};`)
  .join('\n')}
${['alarms', 'reviews', 'rides_taken', 'favorites']
  .map((t) => `INSERT IGNORE INTO ${t} SELECT * FROM ${backup(t)} k WHERE EXISTS (SELECT 1 FROM users u WHERE u.id = k.user_id)${t === 'favorites' ? " AND k.item_type = 'BUS'" : ' AND k.bus_id IS NOT NULL'};`)
  .join('\n')}
UPDATE bookings b JOIN ${backup('bookings')} k ON k.id = b.id SET b.bus_id = k.bus_id, b.trip_id = k.trip_id WHERE k.bus_id IS NOT NULL;
UPDATE ticket_photos p JOIN ${backup('ticket_photos')} k ON k.id = p.id SET p.bus_id = k.bus_id WHERE k.bus_id IS NOT NULL;
DELETE s FROM bus_stops s WHERE s.id LIKE '${STOP}%'
  AND NOT EXISTS (SELECT 1 FROM bus_timetable t WHERE t.stop_id = s.id) AND NOT EXISTS (SELECT 1 FROM bus_route_stops r WHERE r.stop_id = s.id)
  AND NOT EXISTS (SELECT 1 FROM bus_routes r WHERE s.id IN (r.from_stop_id, r.to_stop_id)) AND NOT EXISTS (SELECT 1 FROM bus_trips r WHERE s.id IN (r.from_stop_id, r.to_stop_id))
  AND NOT EXISTS (SELECT 1 FROM shared_rides r WHERE s.id IN (r.from_stop_id, r.to_stop_id)) AND NOT EXISTS (SELECT 1 FROM alarms r WHERE s.id IN (r.get_on_stop_id, r.get_off_stop_id));
${check('every old bus is back', `(SELECT COUNT(*) = 0 FROM ${backup('buses')} k LEFT JOIN buses b ON b.id = k.id WHERE b.id IS NULL)`)}
COMMIT;
DROP TABLE zz_check;
SELECT (SELECT COUNT(*) FROM buses WHERE status = 'APPROVED') AS buses_in_the_app, (SELECT COUNT(*) FROM bus_timetable) AS stop_times;
`

// ---------------------------------------------------------------- files

fs.mkdirSync(outDir, { recursive: true })
const write = (name, data) => {
  fs.writeFileSync(path.join(outDir, name), data)
  console.log(`${name}: ${(fs.statSync(path.join(outDir, name)).size / 1048576).toFixed(2)} MB`)
}
write(`1-backup-${date}.sql`, backupSql)
write(`2-new-buses-${date}.sql.gz`, zlib.gzipSync(importSql, { level: 9 }))
write(`undo-${date}.sql`, undoSql)
const cells = new Map(sheet.buses.map((b) => [b.row, b]))
write(
  'import-notes.json',
  JSON.stringify(
    plan.map((p) => ({
      row: p.row,
      id: String(cells.get(p.row).busNumber ?? ''),
      name: p.busName,
      number: p.busNumber,
      route: p.stops.length ? `${p.stops[0].name} - ${p.stops.at(-1).name}` : '',
      imported: !p.errors.length,
      untimed: !p.errors.length && p.stops[0]?.departure === null,
      estimated: p.estimated,
      trips: p.trips.length,
      errors: p.errors,
      warnings: p.warnings,
    })),
  ),
)
console.log(
  `${plan.length} rows: ${buses.length} buses (${plan.filter((p) => !p.errors.length && p.stops[0].departure === null).length} without times), ` +
    `${trips.length} trips, ${times.length} stop times, ${stops.length} stops (${stops.filter((s) => !s[2]).length} new), ${plan.length - buses.length} not imported; SQL ${(importSql.length / 1048576).toFixed(1)} MB unpacked`,
)
