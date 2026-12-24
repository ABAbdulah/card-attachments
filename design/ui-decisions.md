# CardSweep UI decisions

Decided by the user on 24 December 2026, using `design/ui-revamp.html`. Built in the app the same day. The design guide that describes the result is `DESIGN.md`.

## Decisions, exactly as sent

```
CardSweep UI decisions
Type: Plus Jakarta Sans (brand brief)
Main button: purple (brand brief)

Whole app:
- Yes: Ship real font weights
- Yes: Make selected and off states visible
- Yes: Cancel is a button, never a switch
- Yes: One list row for the whole app
- Yes: One-line header
- Yes: Keep XP off the money screens
- No: No full-screen ad before a result

Screens:
- Home: try something else. Note: i like both A and B add an option to either show calender like B or show a list like A
- Home, first time: proposal (Say what you get)
- Subscriptions: B, Grouped by category
- Subscription details: proposal (Cancel is the button)
- Cancel sheet: proposal (Steps, then confirm). Note: icons are very dead lookking make them either the circle white and text number purple or add logos for cancel  etec
- Add: pick a service: proposal (Logo grid)
- Add: the form: proposal (Price, cycle, calendar)
- Scan a statement: proposal (Show how to get the file). Note: its still too basic can you make it more appealing and attractive current proposal is very amazzing and i loved its simple and asleakness but still
- Scan result and review: proposal (One screen, tick list)
- Cards: proposal (Risk first). Note: its good proposal but ad a tab towswitch between all reccuriing as well or change the working just to show how much user paid this month and how much will hepay next month like a filter but justa  button as in old one
- Progress: A, Savings first, game second
- Alerts: proposal (New, with an action). Note: its nice but we also need mobile app notifications which user gets a  day before the card charges etc or this can be set in setting  that how many days before they want the notification and also repeated like a week  and a day ago etc
- Settings: proposal (Clear groups). Note: add a danger idon agains delete my account
- Pro: try something else
- Welcome: proposal (Small tidy-up). Note: Catch the charges you forgot.
 should we move this text under the phoen screen?
- Sign-in code: proposal (Say it is automatic)
- Choose currency: proposal (Suggested first). Note: but auto detect from statement
```

## What the notes mean for the build

These are Claude's readings of the notes. The app was built from them, and the user has not reviewed the result yet.

| Screen | Reading |
|---|---|
| Whole app | Full-screen ads stay where they are now, before the scan result and before "added" is confirmed. |
| Home | One screen with a List / Calendar control. List is option A, Calendar is option B. Remember the last choice. |
| Cancel sheet | Step numbers become a white circle with a purple number, or each step gets its own icon. |
| Scan a statement | Keep the simple layout. Add more visual appeal. |
| Cards | Keep "risk first". Add a segmented control, either All / Recurring / One-off as in the old screen, or This month / Next month with the amount paid and the amount due. |
| Alerts and Settings | Let the user choose when reminders arrive, more than one at a time, for example a week before and a day before. |
| Settings | Add a warning icon to "Delete my account". |
| Choose currency | Suggest the currency from the scanned statement. The currency screen comes before the first scan, so the phone's region has to give the first guess. |

Before the redesign, renewal reminders were on-device notifications (`mobile/src/lib/reminders.ts`) with a fixed number of days and one on/off switch in Settings. The redesign added the choice of days.

## How the open questions were settled

The user asked for the build without answering these, so Claude chose. Each one is easy to change.

1. Pro: the screen now leads with what this user cannot see yet, using their own numbers.
2. Cards: All / This month / Next month. The two month views show the amount paid and the amount due.
3. Welcome: the headline stays above the phone, because it explains the notifications before they arrive.
4. Reminders start with a week before and a day before.
5. Sign-in code: the user later asked for real accounts, so the app now has Create account and Sign in with a password. The code screen is used to reset a password.
6. The scan result and the review are now one screen, so the full-screen ad shows after the user saves the list, not before it.

To rebuild the page, edit the files in `design/src/` and run `node design/src/build.mjs "D:/Abdullah/Appletto/bank card/design/ui-revamp.html"`.
