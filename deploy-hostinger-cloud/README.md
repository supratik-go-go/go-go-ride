# Manual upload to Hostinger (only if GitHub auto-deploy is off)

Normally nothing here is needed: every push to GitHub `main` goes live by itself in about 30 seconds.

What runs where:

| Piece | Where |
| --- | --- |
| API and download page (`backend-node`) | Hostinger Cloud Startup, Node.js web app on go-goride.com |
| Database | MySQL, hPanel → Databases |
| Uploaded photos and documents | `~/gogoride-data/uploads` in the Hostinger home folder, **outside** the app folder, so a redeploy never wipes them |
| Android app | Phones, talking to `https://go-goride.com/api` |

**Never delete the website in hPanel:** that also deletes `gogoride-data`.

## Upload a new version by hand

1. Double-click **`make-api-package.bat`**. It makes **`gogoride-api.zip`** in this folder, with the newest
   `GO-GO-Ride.apk` if that was built for go-goride.com. No data and no passwords go in.
2. hPanel → **Websites** → go-goride.com → the Node.js app → **Settings & Redeploy** → upload the zip → **Deploy**.
   Entry file `server.js`, Node.js 24.x.
3. Open <https://go-goride.com/api/health>. It must say `"database":"ok"`; if not, it says why.

## Settings (Environment Variables)

The values are in **`production-secrets.txt`** in this folder (private: never share or commit it). The names, and what
each one is for, are in [`backend-node/.env.example`](../backend-node/.env.example). After a change, restart the app.
In live mode the server refuses to run with the sample sign-in secrets from that file.

## Backups

- Database: hPanel → **Databases** → **phpMyAdmin** → **Export**, once a week.
- Photos: hPanel → **File Manager** → `gogoride-data/uploads` → **Download**.

Keep both private: they hold people's accounts.
