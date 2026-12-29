# Answers for Google's forms

Play Console → **Policy and programs → App content** (also under "Set up your app" on the Dashboard). These answers match what app v1.18 does. If the app changes (advertisements, payments, live GPS, phone contacts), the answers must change too.

## Privacy policy

`https://go-goride.com/privacy`

## App access

Choose **All or some functionality is restricted**, then add instructions:

- Name: `Passenger account`
- Username and password: the checker account you made in the app (Step 2 of `1-STEPS.md`)
- Other instructions:

```
Most of the app works without an account: on the opening screen tap "As A Guest".
Reviews, bus alarms on the account, online games and adding a bus need an account: tap "Login" and use the number and password given here. No code is sent.
The app covers West Bengal, India. Try a search from Howrah Station to Esplanade.
```

## Ads

**No**, my app does not contain ads.

## Content ratings

- Email: your support email
- Category: **All other app types** (it is mainly a transport app)
- Violence, sexual content, bad language, drugs: **No**
- Gambling or simulated gambling, real money, betting: **No** (the card games have no betting)
- Can users interact or share content with each other? **Yes** (reviews of buses and drivers, online games)
- Can users report or block other users' content? **Yes** (Report or block, on every review)
- Does the app share the user's current location with other users? **No** (1 Click Help and Live Location only open the user's own SMS or WhatsApp, and the user chooses who gets it)
- Can users buy digital goods? **No**

## Target audience

- Age groups: **13-15, 16-17, 18 and over**. Don't tick any group under 13: that brings Google's Families rules, and our privacy policy says the app is not for children under 13.
- Could the store page appeal to children by mistake? **No**

## News apps

**No**, it is not a news app. Daily News is a small part: headlines from newspapers, each with the paper's name and a link. If Play Console still asks for the News declaration, stop and send Claude a screenshot.

## Government apps

**No**, it is not made by or for a government.

## Financial features

**My app doesn't provide any financial features.** (Share Market News only shows prices. Nobody can buy, sell or invest, and there is no advice.)

## Health apps

**My app doesn't have any health features.**

## Advertising ID

**No**, the app does not use an advertising ID.

## Data safety

**First questions**

| Question | Answer |
| --- | --- |
| Does the app collect or share user data? | Yes |
| Is all of it encrypted on the way? | Yes |
| How do people create an account? | Username and password, and OAuth (Google) |
| Link to delete the account | `https://go-goride.com/delete-account` |
| Can people ask for some data to be deleted without deleting the account? | No |

**Which data** (nothing is shared with other companies; "for" is always **App functionality**, and **Account management** too where it says so)

| Data | Collected | Kept, or only used for a moment | Must the user give it? | For |
| --- | --- | --- | --- | --- |
| Name | Yes | Kept | Optional (guests don't) | App functionality, Account management |
| Email address | Yes | Kept | Optional | App functionality, Account management |
| User IDs | Yes | Kept | Optional | App functionality, Account management |
| Phone number | Yes | Kept | Optional | App functionality, Account management |
| Approximate location | Yes | Only for a moment ("processed ephemerally") | Optional | App functionality |
| Precise location | Yes | Only for a moment | Optional | App functionality |
| Photos | Yes (profile, bus, ticket and vehicle photos) | Kept | Optional | App functionality |
| Files and docs | Yes (a bus owner's papers) | Kept | Optional | App functionality |
| App interactions | Yes (favourites, alarms, rides, game results) | Kept | Optional | App functionality |
| In-app search history | Yes (recent searches) | Kept | Optional | App functionality |
| Other user-generated content | Yes (reviews, reports, support messages, bus details) | Kept | Optional | App functionality |

Leave everything else unticked: contacts, SMS, audio (Google's own voice typing listens, we only get the text), calendar, payment details, health, web browsing, crash logs, device IDs.

One more thing Google asks to be told: each sign-in is kept for 30 days with the phone's type and internet address, so people can spot a sign-in that wasn't theirs. That is already in the privacy policy and is not an advertising or device ID.

## Permissions the app asks for

No special form should appear. If one does, send a screenshot.

| Permission | Why |
| --- | --- |
| Location, only while the app is open | Bus stops near you |
| Notifications | Bus alarms and the morning quote |
| Alarms and reminders | So a bus alarm rings on time |
| Fingerprint | Comes with Google's own sign-in part; the app itself never asks for it |
