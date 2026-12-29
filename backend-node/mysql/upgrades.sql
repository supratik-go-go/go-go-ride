-- Tables added after the move to MySQL (2026-11-25). The server runs this file on every start
-- (src/db.js ensureSchema), so each statement must be safe to run again: CREATE TABLE IF NOT EXISTS.
-- mysql/schema.sql stays the starting design; new tables only go here.

-- v1.10: local police station numbers sent by users, shown on the Emergency Call List once an admin approves them.
CREATE TABLE IF NOT EXISTS police_numbers (
  id           VARCHAR(32)  NOT NULL PRIMARY KEY,
  station_name VARCHAR(190) NOT NULL COMMENT 'e.g. Howrah Police Station',
  area         VARCHAR(190) NOT NULL COMMENT 'Town or locality people search for',
  phone        VARCHAR(64)  NOT NULL,
  status       ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
  sent_by      VARCHAR(32)  NULL,
  reviewed_by  VARCHAR(32)  NULL,
  reviewed_at  DATETIME(3)  NULL,
  created_at   DATETIME(3)  NOT NULL,
  updated_at   DATETIME(3)  NOT NULL,
  KEY ix_police_status (status),
  CONSTRAINT fk_police_sent_by FOREIGN KEY (sent_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_police_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Local police numbers from users, shown after an admin approves';

-- v1.10: second names people say for well-known stops, so voice search finds them ("ধর্মতলা" is
-- Esplanade). Only filled where nobody has set a second name yet.
UPDATE bus_stops SET other_name = 'Dharmatala, ধর্মতলা, धर्मतला, এসপ্ল্যানেড, एस्प्लेनेड' WHERE name = 'Esplanade' AND other_name IS NULL;
UPDATE bus_stops SET other_name = 'Haora Station, হাওড়া স্টেশন, हावड़ा स्टेशन' WHERE name = 'Howrah Station' AND other_name IS NULL;
UPDATE bus_stops SET other_name = 'Rabindra Setu, হাওড়া ব্রিজ' WHERE name = 'Howrah Bridge' AND other_name IS NULL;
UPDATE bus_stops SET other_name = 'Shialdah, শিয়ালদহ, सियालदह' WHERE name = 'Sealdah' AND other_name IS NULL;
UPDATE bus_stops SET other_name = 'Biman Bandar, বিমানবন্দর, Dum Dum Airport' WHERE name = 'Airport' AND other_name IS NULL;
UPDATE bus_stops SET other_name = 'Sector Five, সেক্টর ফাইভ' WHERE name = 'Salt Lake Sector V' AND other_name IS NULL;
UPDATE bus_stops SET other_name = 'Tollyganj, টালিগঞ্জ' WHERE name = 'Tollygunge' AND other_name IS NULL;

-- v1.11: bus ticket photos sent from Add Bus Info; an admin reads the ticket and adds the bus.
CREATE TABLE IF NOT EXISTS ticket_photos (
  id          VARCHAR(32)  NOT NULL PRIMARY KEY,
  sent_by     VARCHAR(32)  NULL,
  photo_url   VARCHAR(500) NOT NULL,
  note        TEXT         NULL,
  status      ENUM('NEW','USED','NOT_USEFUL') NOT NULL DEFAULT 'NEW',
  bus_id      VARCHAR(32)  NULL COMMENT 'The bus added from this ticket',
  reviewed_by VARCHAR(32)  NULL,
  reviewed_at DATETIME(3)  NULL,
  created_at  DATETIME(3)  NOT NULL,
  updated_at  DATETIME(3)  NOT NULL,
  KEY ix_ticket_status (status),
  CONSTRAINT fk_ticket_sent_by FOREIGN KEY (sent_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_ticket_bus FOREIGN KEY (bus_id) REFERENCES buses (id) ON DELETE SET NULL,
  CONSTRAINT fk_ticket_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Bus ticket photos from users, read by an admin';

-- v1.12: a person proves their mobile number by texting a code from it to the GO-GO Ride phone
-- (SMS_RECEIVE_NUMBER). The phone's "SMS Gateway for Android" app passes each SMS to /api/sms/incoming.
CREATE TABLE IF NOT EXISTS phone_checks (
  id          VARCHAR(32)  NOT NULL PRIMARY KEY,
  phone       VARCHAR(64)  NOT NULL COMMENT 'The number that has to send the SMS',
  purpose     ENUM('REGISTER','RESET','CHANGE') NOT NULL,
  code        CHAR(6)      NOT NULL COMMENT 'Shown in the app; the person texts it',
  token_hash  VARCHAR(100) NOT NULL COMMENT 'Scrambled key the app uses to ask about this check',
  verified_at DATETIME(3)  NULL COMMENT 'When the SMS came from the right number',
  used_at     DATETIME(3)  NULL,
  expires_at  DATETIME(3)  NOT NULL,
  created_at  DATETIME(3)  NOT NULL,
  KEY ix_phone_checks_match (phone, code),
  KEY ix_phone_checks_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Mobile number checks: the person sends an SMS with the code';

-- v1.12: people who sign in with Google have no mobile number until they add one, so users.phone may
-- be empty. The ALTER runs only while the column still says NOT NULL (the unique key stays; MySQL
-- allows any number of empty values in it).
SET @phone_required = (SELECT IS_NULLABLE = 'NO' FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'phone');
SET @make_phone_optional = IF(@phone_required, "ALTER TABLE users MODIFY phone VARCHAR(64) NULL COMMENT 'Empty after a Google sign-in until the person adds it'", 'DO 0');
PREPARE make_phone_optional FROM @make_phone_optional;
EXECUTE make_phone_optional;
DEALLOCATE PREPARE make_phone_optional;

-- v1.12: the Google account each Google sign-in belongs to (Google's account id; no password is kept).
CREATE TABLE IF NOT EXISTS user_logins (
  id         VARCHAR(32)  NOT NULL PRIMARY KEY,
  user_id    VARCHAR(32)  NOT NULL,
  provider   ENUM('GOOGLE') NOT NULL,
  subject    VARCHAR(190) NOT NULL COMMENT 'The Google account id',
  email      VARCHAR(190) NULL,
  created_at DATETIME(3)  NOT NULL,
  UNIQUE KEY uq_user_logins (provider, subject),
  KEY ix_user_logins_user (user_id),
  CONSTRAINT fk_user_logins_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Google accounts used to sign in';

-- v1.13: 6-digit codes sent by email to reset a forgotten password (free: no SMS, no phone).
CREATE TABLE IF NOT EXISTS reset_codes (
  id         VARCHAR(32)  NOT NULL PRIMARY KEY,
  user_id    VARCHAR(32)  NOT NULL,
  code_hash  VARCHAR(100) NOT NULL COMMENT 'Scrambled (bcrypt); the code itself is only in the email',
  attempts   INT          NOT NULL DEFAULT 0,
  expires_at DATETIME(3)  NOT NULL,
  used_at    DATETIME(3)  NULL,
  created_at DATETIME(3)  NOT NULL,
  KEY ix_reset_codes_user (user_id, created_at),
  CONSTRAINT fk_reset_codes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Forgot-password codes sent by email';

-- v1.13: Recent Searches showed "Anywhere -> Anywhere" for searches by picked stops (only their ids
-- were sent, so no names were kept). Those entries can't be repaired, so they go; new ones keep names.
DELETE FROM recent_searches WHERE from_text IS NULL AND to_text IS NULL AND search_text IS NULL;

-- v1.13: Forgot password sends its code only to a confirmed email (one whose code came back), so a
-- stranger's address typed by mistake can't reset the password. Empty = not confirmed; a changed
-- email empties it. The ALTER runs only while the column is missing.
SET @confirm_missing = (SELECT COUNT(*) = 0 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'email_confirmed_at');
SET @add_confirm = IF(@confirm_missing, "ALTER TABLE users ADD COLUMN email_confirmed_at DATETIME(3) NULL COMMENT 'When the email was confirmed with a code; empty = not confirmed' AFTER email", 'DO 0');
PREPARE add_confirm FROM @add_confirm;
EXECUTE add_confirm;
DEALLOCATE PREPARE add_confirm;
-- A Gmail that came with a Google sign-in was confirmed by Google.
UPDATE users u JOIN user_logins l ON l.user_id = u.id AND l.provider = 'GOOGLE' SET u.email_confirmed_at = l.created_at WHERE u.email_confirmed_at IS NULL AND u.email = l.email;

-- v1.13: 6-digit codes that confirm an email (Edit Profile). The email confirmed is the one in the row.
CREATE TABLE IF NOT EXISTS email_codes (
  id         VARCHAR(32)  NOT NULL PRIMARY KEY,
  user_id    VARCHAR(32)  NOT NULL,
  email      VARCHAR(190) NOT NULL COMMENT 'The email the code was sent to',
  code_hash  VARCHAR(100) NOT NULL COMMENT 'Scrambled (bcrypt); the code itself is only in the email',
  attempts   INT          NOT NULL DEFAULT 0,
  expires_at DATETIME(3)  NOT NULL,
  used_at    DATETIME(3)  NULL,
  created_at DATETIME(3)  NOT NULL,
  KEY ix_email_codes_user (user_id, created_at),
  CONSTRAINT fk_email_codes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Codes that confirm an email';

-- v1.15: where a Local Vehicle driver works: places (localities, stands, bus stops), West Bengal
-- districts and PIN codes. Local Vehicle search matches any of them.
CREATE TABLE IF NOT EXISTS local_vehicle_places (
  vehicle_id VARCHAR(32) NOT NULL,
  kind       ENUM('PLACE','DISTRICT','PIN') NOT NULL,
  value      VARCHAR(80) NOT NULL COMMENT 'A place name, a district or a 6-digit PIN code',
  sort_order INT         NOT NULL DEFAULT 0 COMMENT 'The order the driver gave them in',
  PRIMARY KEY (vehicle_id, kind, value),
  KEY ix_local_vehicle_places_search (kind, value),
  CONSTRAINT fk_local_vehicle_places_vehicle FOREIGN KEY (vehicle_id) REFERENCES local_vehicles (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Where each Local Vehicle driver gives service';

-- v1.15: up to 4 photos per Local Vehicle; the first is also kept in local_vehicles.picture_url
-- for apps before v1.15.
CREATE TABLE IF NOT EXISTS local_vehicle_photos (
  id         VARCHAR(32)  NOT NULL PRIMARY KEY,
  vehicle_id VARCHAR(32)  NOT NULL,
  url        VARCHAR(500) NOT NULL,
  sort_order INT          NOT NULL DEFAULT 0,
  created_at DATETIME(3)  NOT NULL,
  KEY ix_local_vehicle_photos_vehicle (vehicle_id, sort_order),
  CONSTRAINT fk_local_vehicle_photos_vehicle FOREIGN KEY (vehicle_id) REFERENCES local_vehicles (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Photos of Local Vehicles (at most 4 each)';
-- A photo added before v1.15 becomes the vehicle's first photo (once).
INSERT INTO local_vehicle_photos (id, vehicle_id, url, sort_order, created_at)
SELECT CONCAT('lvp', LEFT(MD5(v.id), 25)), v.id, v.picture_url, 0, v.updated_at
FROM local_vehicles v
WHERE v.picture_url IS NOT NULL AND v.picture_url <> ''
  AND NOT EXISTS (SELECT 1 FROM local_vehicle_photos p WHERE p.vehicle_id = v.id);

-- v1.15: rides a passenger took, for "How was your ride?". Noted when they set an alarm, open Track
-- Live for their trip or tap Call Driver; only people with a finished ride can rate a bus or driver.
CREATE TABLE IF NOT EXISTS rides_taken (
  id               VARCHAR(32) NOT NULL PRIMARY KEY,
  user_id          VARCHAR(32) NOT NULL,
  bus_id           VARCHAR(32) NULL,
  local_vehicle_id VARCHAR(32) NULL,
  alarm_id         VARCHAR(32) NULL COMMENT 'The alarm that noted it; cancelling the alarm drops the ride',
  from_stop_id     VARCHAR(32) NULL,
  to_stop_id       VARCHAR(32) NULL,
  ride_date        DATE        NOT NULL,
  ends_at          DATETIME(3) NOT NULL COMMENT 'When the ride should be over: the bus reaches the stop, or 30 minutes after the call',
  status           ENUM('OPEN','RATED','DISMISSED') NOT NULL DEFAULT 'OPEN' COMMENT 'DISMISSED: the passenger said they did not ride',
  created_at       DATETIME(3) NOT NULL,
  KEY ix_rides_taken_user (user_id, status, ends_at),
  KEY ix_rides_taken_alarm (alarm_id),
  CONSTRAINT fk_rides_taken_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_rides_taken_bus FOREIGN KEY (bus_id) REFERENCES buses (id) ON DELETE CASCADE,
  CONSTRAINT fk_rides_taken_vehicle FOREIGN KEY (local_vehicle_id) REFERENCES local_vehicles (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Rides passengers took, for rating after the ride';


-- v1.15: the 5 AM morning quote (owner, 2026-12-11). Phones fetch the next days' quotes and schedule
-- them (GET /morning-quotes); admins edit the list at /admin/morning-quotes. A dated quote (a festival)
-- wins on its day, every_year repeats it on the same day and month; other days take turns between
-- Bengali and English.
CREATE TABLE IF NOT EXISTS morning_quotes (
  id         VARCHAR(32)  NOT NULL PRIMARY KEY,
  kind       ENUM('BENGALI','ENGLISH','FESTIVAL') NOT NULL,
  title      VARCHAR(120) NULL COMMENT 'Notification title; empty: Good morning / সুপ্রভাত',
  text       VARCHAR(600) NOT NULL,
  author     VARCHAR(120) NULL,
  show_on    DATE         NULL COMMENT 'Only on this day (a festival); NULL: in the daily turns',
  every_year TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '1: show_on repeats on the same day and month every year',
  active     TINYINT(1)   NOT NULL DEFAULT 1,
  created_by VARCHAR(32)  NULL,
  created_at DATETIME(3)  NOT NULL,
  updated_at DATETIME(3)  NOT NULL,
  KEY ix_morning_quotes_show_on (show_on),
  CONSTRAINT fk_morning_quotes_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='The 5 AM morning quote, scheduled on each phone';

-- Starter quotes, only while the list is empty (an admin's deletions are not undone on the next start).
INSERT INTO morning_quotes (id, kind, title, text, author, show_on, every_year, active, created_by, created_at, updated_at)
SELECT * FROM (
SELECT 'mqseed001' AS id, 'BENGALI' AS kind, NULL AS title, 'নতুন সকাল, নতুন আশা। আজকের দিনটা হোক আপনার মনের মতো।' AS text, NULL AS author, NULL AS show_on, 0 AS every_year, 1 AS active, NULL AS created_by, '2026-12-11 00:00:00.001' AS created_at, '2026-12-11 00:00:00.001' AS updated_at
UNION ALL SELECT 'mqseed002', 'BENGALI', NULL, 'যাত্রা যত লম্বাই হোক, প্রথম পা-টাই সবচেয়ে জরুরি। শুভ সকাল!', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.002', '2026-12-11 00:00:00.002'
UNION ALL SELECT 'mqseed003', 'BENGALI', NULL, 'হাসিমুখে দিন শুরু করুন, পথ নিজেই সহজ হয়ে যাবে।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.003', '2026-12-11 00:00:00.003'
UNION ALL SELECT 'mqseed004', 'BENGALI', NULL, 'পরিশ্রমের কোনো বিকল্প নেই। আজও এগিয়ে চলুন নিজের লক্ষ্যের দিকে।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.004', '2026-12-11 00:00:00.004'
UNION ALL SELECT 'mqseed005', 'BENGALI', NULL, 'সূর্য যেমন রোজ নতুন করে ওঠে, আপনিও আজ নতুন করে শুরু করুন।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.005', '2026-12-11 00:00:00.005'
UNION ALL SELECT 'mqseed006', 'BENGALI', NULL, 'ছোট ছোট ভালো কাজই বড় পরিবর্তন আনে। আজ অন্তত একটা ভালো কাজ করুন।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.006', '2026-12-11 00:00:00.006'
UNION ALL SELECT 'mqseed007', 'BENGALI', NULL, 'আজ বাড়ির বড়দের একটা ফোন করুন, ওঁদের মুখে হাসি ফুটবে।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.007', '2026-12-11 00:00:00.007'
UNION ALL SELECT 'mqseed008', 'BENGALI', NULL, 'সময়মতো বেরোন, নিরাপদে পৌঁছান। শুভ যাত্রা!', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.008', '2026-12-11 00:00:00.008'
UNION ALL SELECT 'mqseed009', 'BENGALI', NULL, 'গতকালের চিন্তা গতকালেই থাক। আজকের দিনটা উপভোগ করুন।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.009', '2026-12-11 00:00:00.009'
UNION ALL SELECT 'mqseed010', 'BENGALI', NULL, 'নিজের উপর বিশ্বাস রাখুন, আপনি যতটা ভাবেন তার চেয়েও বেশি পারেন।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.010', '2026-12-11 00:00:00.010'
UNION ALL SELECT 'mqseed011', 'BENGALI', NULL, 'এক কাপ চা, এক টুকরো রোদ আর এক মুঠো আশা। শুভ সকাল!', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.011', '2026-12-11 00:00:00.011'
UNION ALL SELECT 'mqseed012', 'BENGALI', NULL, 'মাটির কাছাকাছি থাকুন, স্বপ্ন দেখুন আকাশ ছোঁয়ার।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.012', '2026-12-11 00:00:00.012'
UNION ALL SELECT 'mqseed013', 'BENGALI', NULL, 'ভুল থেকেই শেখা হয়। ভয় না পেয়ে আজ নতুন কিছু চেষ্টা করুন।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.013', '2026-12-11 00:00:00.013'
UNION ALL SELECT 'mqseed014', 'BENGALI', NULL, 'অন্যকে সাহায্য করলে নিজের মনটাও ভালো থাকে।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.014', '2026-12-11 00:00:00.014'
UNION ALL SELECT 'mqseed015', 'BENGALI', NULL, 'ধৈর্য ধরুন, ভালো সময় আসবেই।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.015', '2026-12-11 00:00:00.015'
UNION ALL SELECT 'mqseed016', 'BENGALI', NULL, 'বাসে বয়স্ক মানুষকে সিট ছেড়ে দিন। ছোট্ট কাজ, বড় মন।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.016', '2026-12-11 00:00:00.016'
UNION ALL SELECT 'mqseed017', 'BENGALI', NULL, 'প্রতিটা দিনই একটা নতুন পাতা। আজ সেখানে সুন্দর কিছু লিখুন।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.017', '2026-12-11 00:00:00.017'
UNION ALL SELECT 'mqseed018', 'BENGALI', NULL, 'কাজকে ভালোবাসুন, সাফল্য নিজেই আসবে।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.018', '2026-12-11 00:00:00.018'
UNION ALL SELECT 'mqseed019', 'BENGALI', NULL, 'মন ভালো রাখুন, শরীর ভালো রাখুন। একটু হাঁটুন, একটু হাসুন।', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.019', '2026-12-11 00:00:00.019'
UNION ALL SELECT 'mqseed020', 'BENGALI', NULL, 'যেখানেই যান, ভালোবাসা সঙ্গে নিয়ে যান। শুভ সকাল!', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.020', '2026-12-11 00:00:00.020'
UNION ALL SELECT 'mqseed021', 'ENGLISH', NULL, 'Arise, awake, and stop not till the goal is reached.', 'Swami Vivekananda', NULL, 0, 1, NULL, '2026-12-11 00:00:00.021', '2026-12-11 00:00:00.021'
UNION ALL SELECT 'mqseed022', 'ENGLISH', NULL, 'Faith is the bird that feels the light and sings when the dawn is still dark.', 'Rabindranath Tagore', NULL, 0, 1, NULL, '2026-12-11 00:00:00.022', '2026-12-11 00:00:00.022'
UNION ALL SELECT 'mqseed023', 'ENGLISH', NULL, 'Every journey begins with a single step. Take yours today. Good morning!', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.023', '2026-12-11 00:00:00.023'
UNION ALL SELECT 'mqseed024', 'ENGLISH', NULL, 'Start your day with a smile. The road feels shorter that way.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.024', '2026-12-11 00:00:00.024'
UNION ALL SELECT 'mqseed025', 'ENGLISH', NULL, 'Let your life lightly dance on the edges of Time like dew on the tip of a leaf.', 'Rabindranath Tagore', NULL, 0, 1, NULL, '2026-12-11 00:00:00.025', '2026-12-11 00:00:00.025'
UNION ALL SELECT 'mqseed026', 'ENGLISH', NULL, 'Small steps every day lead to big changes.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.026', '2026-12-11 00:00:00.026'
UNION ALL SELECT 'mqseed027', 'ENGLISH', NULL, 'Take up one idea. Make that one idea your life.', 'Swami Vivekananda', NULL, 0, 1, NULL, '2026-12-11 00:00:00.027', '2026-12-11 00:00:00.027'
UNION ALL SELECT 'mqseed028', 'ENGLISH', NULL, 'Kindness costs nothing. Share some today.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.028', '2026-12-11 00:00:00.028'
UNION ALL SELECT 'mqseed029', 'ENGLISH', NULL, 'Leave a little early, travel safe, arrive happy.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.029', '2026-12-11 00:00:00.029'
UNION ALL SELECT 'mqseed030', 'ENGLISH', NULL, 'The butterfly counts not months but moments, and has time enough.', 'Rabindranath Tagore', NULL, 0, 1, NULL, '2026-12-11 00:00:00.030', '2026-12-11 00:00:00.030'
UNION ALL SELECT 'mqseed031', 'ENGLISH', NULL, 'Today is a fresh start. Make it count.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.031', '2026-12-11 00:00:00.031'
UNION ALL SELECT 'mqseed032', 'ENGLISH', NULL, 'Believe in yourself. You are stronger than you think.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.032', '2026-12-11 00:00:00.032'
UNION ALL SELECT 'mqseed033', 'ENGLISH', NULL, 'You have to grow from the inside out.', 'Swami Vivekananda', NULL, 0, 1, NULL, '2026-12-11 00:00:00.033', '2026-12-11 00:00:00.033'
UNION ALL SELECT 'mqseed034', 'ENGLISH', NULL, 'Do your best today. The results will follow.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.034', '2026-12-11 00:00:00.034'
UNION ALL SELECT 'mqseed035', 'ENGLISH', NULL, 'A good morning starts with a grateful heart.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.035', '2026-12-11 00:00:00.035'
UNION ALL SELECT 'mqseed036', 'ENGLISH', NULL, 'The sun rises every day. So can your hope.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.036', '2026-12-11 00:00:00.036'
UNION ALL SELECT 'mqseed037', 'ENGLISH', NULL, 'Strength is life, weakness is death.', 'Swami Vivekananda', NULL, 0, 1, NULL, '2026-12-11 00:00:00.037', '2026-12-11 00:00:00.037'
UNION ALL SELECT 'mqseed038', 'ENGLISH', NULL, 'Help someone today. It will make your own day brighter.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.038', '2026-12-11 00:00:00.038'
UNION ALL SELECT 'mqseed039', 'ENGLISH', NULL, 'Every morning is a new chance. Use it well.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.039', '2026-12-11 00:00:00.039'
UNION ALL SELECT 'mqseed040', 'ENGLISH', NULL, 'Drink some water, take a deep breath, and enjoy the ride today.', NULL, NULL, 0, 1, NULL, '2026-12-11 00:00:00.040', '2026-12-11 00:00:00.040'
UNION ALL SELECT 'mqseed041', 'FESTIVAL', 'Happy New Year 🎉', 'নতুন বছর ভালো কাটুক, সব স্বপ্ন সত্যি হোক। Happy New Year from GO-GO Ride!', NULL, '2026-01-01', 1, 1, NULL, '2026-12-11 00:00:00.041', '2026-12-11 00:00:00.041'
UNION ALL SELECT 'mqseed042', 'FESTIVAL', 'জাতীয় যুব দিবস 🙏', 'স্বামী বিবেকানন্দের জন্মদিনে প্রণাম। জাতীয় যুব দিবসের শুভেচ্ছা!', NULL, '2026-01-12', 1, 1, NULL, '2026-12-11 00:00:00.042', '2026-12-11 00:00:00.042'
UNION ALL SELECT 'mqseed043', 'FESTIVAL', 'নেতাজি জয়ন্তী 🇮🇳', 'নেতাজি সুভাষচন্দ্র বসুর জন্মজয়ন্তীতে শ্রদ্ধা জানাই। জয় হিন্দ!', NULL, '2026-01-23', 1, 1, NULL, '2026-12-11 00:00:00.043', '2026-12-11 00:00:00.043'
UNION ALL SELECT 'mqseed044', 'FESTIVAL', 'Happy Republic Day 🇮🇳', 'সাধারণতন্ত্র দিবসের শুভেচ্ছা! Happy Republic Day.', NULL, '2026-01-26', 1, 1, NULL, '2026-12-11 00:00:00.044', '2026-12-11 00:00:00.044'
UNION ALL SELECT 'mqseed045', 'FESTIVAL', 'ভাষা দিবস 💐', 'আমার ভাষা, আমার গর্ব। আন্তর্জাতিক মাতৃভাষা দিবসের শুভেচ্ছা।', NULL, '2026-02-21', 1, 1, NULL, '2026-12-11 00:00:00.045', '2026-12-11 00:00:00.045'
UNION ALL SELECT 'mqseed046', 'FESTIVAL', 'Happy Independence Day 🇮🇳', 'স্বাধীনতা দিবসের শুভেচ্ছা! Happy Independence Day.', NULL, '2026-08-15', 1, 1, NULL, '2026-12-11 00:00:00.046', '2026-12-11 00:00:00.046'
UNION ALL SELECT 'mqseed047', 'FESTIVAL', 'শিক্ষক দিবস 🙏', 'শিক্ষক দিবসে সকল শিক্ষককে প্রণাম। Happy Teachers'' Day!', NULL, '2026-09-05', 1, 1, NULL, '2026-12-11 00:00:00.047', '2026-12-11 00:00:00.047'
UNION ALL SELECT 'mqseed048', 'FESTIVAL', 'গান্ধী জয়ন্তী 🙏', 'গান্ধী জয়ন্তীতে বাপুজিকে শ্রদ্ধা। সত্য আর অহিংসার পথে চলি।', NULL, '2026-10-02', 1, 1, NULL, '2026-12-11 00:00:00.048', '2026-12-11 00:00:00.048'
UNION ALL SELECT 'mqseed049', 'FESTIVAL', 'শিশু দিবস 🎈', 'শিশু দিবসের শুভেচ্ছা! Every child is a star. Happy Children''s Day.', NULL, '2026-11-14', 1, 1, NULL, '2026-12-11 00:00:00.049', '2026-12-11 00:00:00.049'
UNION ALL SELECT 'mqseed050', 'FESTIVAL', 'Merry Christmas 🎄', 'বড়দিনের শুভেচ্ছা! Merry Christmas from GO-GO Ride.', NULL, '2026-12-25', 1, 1, NULL, '2026-12-11 00:00:00.050', '2026-12-11 00:00:00.050'
) AS starter
WHERE NOT EXISTS (SELECT 1 FROM morning_quotes);

-- v1.16: Add Bus Info takes a photo of the bus itself (its name and route boards) as well as the
-- ticket; both go to the same admin list, told apart by kind. The ALTER runs only while the column
-- is missing; older rows (and older apps) are tickets.
SET @kind_missing = (SELECT COUNT(*) = 0 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'ticket_photos' AND column_name = 'kind');
SET @add_kind = IF(@kind_missing, "ALTER TABLE ticket_photos ADD COLUMN kind ENUM('TICKET','BUS') NOT NULL DEFAULT 'TICKET' COMMENT 'A photo of the ticket or of the bus' AFTER photo_url", 'DO 0');
PREPARE add_kind FROM @add_kind;
EXECUTE add_kind;
DEALLOCATE PREPARE add_kind;

-- v1.16: buses whose times nobody knows yet are shown as "time not known" (owner, 2026-12-26), so a
-- timetable row may have no times. The ALTER runs only while the column still says NOT NULL.
SET @time_required = (SELECT IS_NULLABLE = 'NO' FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bus_timetable' AND column_name = 'arrival_time');
SET @make_time_optional = IF(@time_required, "ALTER TABLE bus_timetable MODIFY arrival_time TIME NULL COMMENT 'Empty = time not known yet', MODIFY departure_time TIME NULL COMMENT 'Empty = time not known yet'", 'DO 0');
PREPARE make_time_optional FROM @make_time_optional;
EXECUTE make_time_optional;
DEALLOCATE PREPARE make_time_optional;

-- v1.18: reports of a review or a local vehicle listing (needed for Google Play). An admin hides the
-- review / switches the listing off, or keeps it, at /admin/content-reports.
CREATE TABLE IF NOT EXISTS content_reports (
  id               VARCHAR(32)  NOT NULL PRIMARY KEY,
  kind             ENUM('REVIEW','VEHICLE') NOT NULL,
  review_id        VARCHAR(32)  NULL,
  local_vehicle_id VARCHAR(32)  NULL,
  reason           ENUM('SPAM','OFFENSIVE','PRIVATE','UNSAFE','OTHER') NOT NULL,
  details          VARCHAR(500) NULL COMMENT 'What the person who reported it wrote',
  reported_text    TEXT         NULL COMMENT 'The text when it was reported; the writer can change it later',
  status           ENUM('NEW','REMOVED','KEPT') NOT NULL DEFAULT 'NEW',
  reported_by      VARCHAR(32)  NULL,
  reviewed_by      VARCHAR(32)  NULL,
  reviewed_at      DATETIME(3)  NULL,
  created_at       DATETIME(3)  NOT NULL,
  updated_at       DATETIME(3)  NOT NULL,
  KEY ix_content_reports_status (status, created_at),
  CONSTRAINT fk_content_reports_review FOREIGN KEY (review_id) REFERENCES reviews (id) ON DELETE CASCADE,
  CONSTRAINT fk_content_reports_vehicle FOREIGN KEY (local_vehicle_id) REFERENCES local_vehicles (id) ON DELETE CASCADE,
  CONSTRAINT fk_content_reports_sender FOREIGN KEY (reported_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_content_reports_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Reviews and listings people reported';
