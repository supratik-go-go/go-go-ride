# GO-GO Ride: the Android app

A React app packaged as a phone app with [Capacitor](https://capacitorjs.com/). App id: `com.gogoride.app` (permanent).
How the code is organised: [`../README.md`](../README.md) and [`CONVENTIONS.md`](CONVENTIONS.md). iPhone: [`IOS.md`](IOS.md).

| Phone-only feature | Where |
| --- | --- |
| App icon, name, splash screen | `android/app/src/main/res/` |
| Bus alarms ring even when the app is closed; the 5 AM quote | `src/native/alarmNotifications.js`, `src/native/morningQuotes.js` |
| Back button, status bar, start screen | `src/native/NativeBridge.jsx` |
| Voice typing, Sign in with Google, the phone's location settings | `GoGoDevicePlugin.java`, `src/native/device.js` |
| Update popup (not in the Google Play build) | `src/native/UpdatePrompt.jsx` |
| Server address: fixed for the live app, changeable in Wi-Fi test builds | `src/api/client.js`, `src/native/AppSettings.jsx` |

## See it on this PC

Double-click **`start-gogo-ride.bat`** in the main folder (or `preview-app.bat` here). It opens the app in a phone-sized
window. Phone-only features need the real app.

## Build it

Needs Android Studio (opened once, so it downloads the Android SDK) and Node.js 24.

| For | How |
| --- | --- |
| A new version for everyone | `release-app.bat` in the main folder |
| Google Play | `build-play.bat` in the main folder, then [`play-store/1-STEPS.md`](../play-store/1-STEPS.md) |
| The live app, by hand | `build-apk.bat https://go-goride.com/api` |
| Testing against this PC on the same Wi-Fi | `build-apk.bat http://192.168.1.9:8000/api` with this PC's address, which `start-gogo-ride.bat phone` prints |

The app file is `GO-GO-Ride.apk` in this folder. The version is in `android/app/build.gradle`. Live builds are signed with
the private key in `android/keystore/`: without that key nobody can update the app any more, so keep a copy elsewhere.
Plain `http` works only in Wi-Fi test builds (`scripts/set-cap-config.mjs` switches it).
