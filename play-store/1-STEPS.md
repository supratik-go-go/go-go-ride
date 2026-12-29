# GO-GO Ride on Google Play: what to click

Menu names in Play Console change a little from time to time. If something looks different, send Claude a screenshot.
Never send passwords, card details or ID photos in the chat.

**In this folder**

| File | For |
| --- | --- |
| `GO-GO-Ride.aab` | The app file to upload (made by `build-play.bat`; it stays on this PC and is not on GitHub) |
| `2-store-page.md` | Name, descriptions and category to copy |
| `3-form-answers.md` | The answer to each question Google asks |
| `pictures/` | Icon, banner and phone screenshots |

---

## Step 1: Developer account

1. Open **play.google.com/console** and sign in with a Google account you will keep for good.
2. Choose **Personal** (or **Organisation** if you have a registered business and a D-U-N-S number).
3. Pay the US$25 once, with a Visa or Mastercard. Prepaid cards are not accepted.
4. Finish the identity check: your legal name, address, ID, phone, email, and an Android phone with the Play Console app.

Your legal name, country and developer email will be public on Google Play.

## Step 2: Before you upload

- [ ] The new server version must be live (Claude pushes it after your yes). Check that https://go-goride.com/delete-account opens.
- [ ] GO-GO Ride app → **Admin → Settings**: put in your real support **email** and **phone number**. Until then the app shows a sample number, +91 98300 00000, as our helpline. Then open https://go-goride.com/delete-account and check that they show. Google opens that page, and it must work for someone who no longer has the app.
- [ ] Create a normal passenger account in the app for Google's checkers, with a new password you use nowhere else. You type it into Play Console in Step 4; don't send it in the chat.

## Step 3: Create the app

1. **Create app**. Name: see `2-store-page.md`. Language: **English (India)**. Type: **App**. Price: **Free**.
2. Tick the declarations and press **Create app**.

## Step 4: Fill in the forms

Dashboard → **Set up your app**. Open each line and copy the answers from `3-form-answers.md`. Then **Store listing**: copy the texts from `2-store-page.md` and add the files from `pictures/`.

## Step 5: The signing key (do this once, before the first upload)

**This is the only step that can't be undone easily.** The app on people's phones is signed with our own key. If Google makes a new key, nobody who has the app now can update it from Google Play: they would have to uninstall it first. Sign in with Google would also stop working in the Play version.

1. **Test and release → Testing → Internal testing → Create new release**.
2. Under **App signing**, press **Change app signing key**. Do not press Continue with the Google key.
3. Choose **Export and upload a key from Java keystore**.
4. **Stop here and send Claude a screenshot.** The page gives a small tool and a command. Claude will help you run it with our key file.

## Step 6: Try it yourself first

1. In the same release, upload `GO-GO-Ride.aab`. Press **Next**, then **Save and publish**.
2. **Testers** tab: make a list with your own Gmail address. Open the link it shows on your phone and install.
3. Check: the app opens over the old one without uninstalling, you are still signed in, Continue with Google works, a bus alarm rings, and Settings → App updates says "Updates come from Google Play".

## Step 7: The 14-day test

New personal accounts must do this before going public.

1. **Testing → Closed testing → Create track** (or use Alpha). Countries: **India**. Add the same app version.
2. **Testers**: add 15 to 20 Gmail addresses. At least **12 must stay in for 14 days in a row**, so take a few extra.
3. Send for review. When Google approves it, send everyone the link with this message:

> আমাদের GO-GO Ride অ্যাপটা Google Play-তে আনার জন্য আপনার সাহায্য চাই। এই লিঙ্কে গিয়ে "Become a tester" চাপুন, তারপর Google Play থেকে অ্যাপটা ইনস্টল করুন। অন্তত ১৪ দিন অ্যাপটা রাখবেন, মাঝে মাঝে ব্যবহার করবেন, আর কোনো অসুবিধা হলে আমাকে জানাবেন। ধন্যবাদ!

4. Write down what they tell you. Google asks what testers said and what you changed.

## Step 8: Go public

1. After 14 days: Dashboard → **Apply for production**, and answer the questions about the test honestly. Google usually answers within 7 days.
2. **Production → Create new release**, choose the tested version, country **India**, and send it for review.
3. When it is live, tell Claude. The download page and the update popup in the old app should then point to Google Play.

---

## Every new version after that

1. `release-app.bat` as before (new version number, the APK for the website).
2. `build-play.bat` makes `GO-GO-Ride.aab` with the same version.
3. Play Console → Production → Create new release → upload the file → write what is new → send for review.
