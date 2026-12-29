# Security

What protects people's data, and what to keep true when the code changes. Found holes are not written here
(the repositories have been public): they go in the git-ignored `private/` folder.

## Server (`backend-node`)

| Rule | Where |
| --- | --- |
| Every address says who may call it: `requireUser`, `requireAdmin`, ... The app hiding a button is not protection | `src/middleware/auth.js`, listed in [`API.md`](API.md) |
| Someone else's bus, vehicle, alarm or ticket is refused, not only hidden | the route file of each area |
| Public replies never show who added a bus, or a reviewer's phone or email | `src/services/privacy.js`, `src/serialize.js` |
| Request values go into SQL as `?` parameters only | `src/db.js` |
| Passwords are kept as bcrypt hashes; codes and long-lived sign-ins as hashes | `src/services/credentials.js` |
| 10 wrong passwords per account in 15 minutes, on every page that asks for one | `src/services/passwordCheck.js` |
| Limits per internet address for signing in, codes, uploads and open forms | `src/middleware/rateLimits.js` |
| Every text has a length limit before a pattern (regex) reads it: the server is one program, so one slow check stops the app for everyone | the validators; `tests/unit/longTexts.test.mjs` |
| Uploads are checked by their content, not their name; photos lose their hidden details (GPS place) | `src/services/uploads.js`, `src/utils/fileTypes.js` |
| Browser protection headers, and page rules for the website | `src/middleware/securityHeaders.js` |
| Live mode is the default, never shows one-time codes and refuses sample secrets | `src/config.js` |

## App (`go-go-ride apk`)

- Talks to the server over HTTPS only. The built app may load only its own files, our server, map and news
  pictures and TradingView's price box (`pageRules` in `vite.config.js`). Something new from another site has to be added there.
- The sign-in, SOS contacts and searches never go into Android backups (`data_extraction_rules.xml`).
- Permissions: internet, location (asked when needed), notifications and alarms. A new one also changes
  `play-store/3-form-answers.md` and the privacy page.

## Never in git

`production-secrets.txt`, `.env`, the signing key (`android/keystore/`, `keystore.properties`), databases, `backend-node/data/`,
`backend-node/seed/`, `private/`. People's phone numbers and emails don't belong in tracked files either.

## Before a release

1. In `backend-node`: `node --test "tests/unit/*.test.mjs"` and `node tests/api-check.mjs` (its last cases, `99-zz-security`, try the holes that were closed).
2. `npm audit` in `backend-node` and in `go-go-ride apk`.
3. New personal data, permission or outside service: update `/privacy`, `/delete-account` and `play-store/3-form-answers.md`.
