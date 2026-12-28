# CardSweep design guide

A calm, friendly subscription tracker in violet and indigo. The money comes first, one purple marks what you can press, and a small card mascot gives it a face. The screens were redesigned on 24 December 2026 from the choices in [design/ui-decisions.md](design/ui-decisions.md). Brand rules are in [brand/BRAND_BRIEF.md](brand/BRAND_BRIEF.md).

All values live in `mobile/src/theme/tokens.ts`. Screens read them through `useTheme()` and never hardcode a colour, a space or a radius.

## Colour

| Role | Token | Dark | Light |
|---|---|---|---|
| Canvas | `background` | `#14102B` | `#F3EEFF` |
| Cards, sheets, tab bar | `surface` | `#211B39` | `#FFFFFF` |
| Secondary buttons, tinted fills | `surfaceRaised`, `surfaceTint` | `#282046`, `#2D2451` | `#EBE4F8`, `#E5DCF6` |
| Main button, selected, switched on | `primary` | `#7C5CE6` | `#6F50D1` |
| Purple text and small icons | `link` | `#C3B4FF` | `#5A3DB8` |
| Text | `text`, `textMuted` | `#FBF6EC`, `#B7ACD9` | `#1E1745`, `#62587B` |
| Saved, cancelled, privacy | `success` | `#55C99B` | `#096B56` |
| Trials, price rises, levels | `reward` | `#FFB88A` | `#99512D` |
| Still charging, delete | `danger` | `#FF8585` | `#A92E39` |

- Purple means "press this" or "this is selected". A screen has one purple button.
- Shares of spending use five shades of the brand purple (`StackBar`), strongest for the largest share. Dots in the rows below repeat the shade.
- The app follows the phone's light or dark setting. A test checks text contrast against WCAG AA in both.
- The phone picture on Welcome stays dark in both themes.

## Type

Plus Jakarta Sans for everything, in four files: Regular, Medium, SemiBold and Bold. They are in `mobile/assets/fonts`, linked with `npx react-native-asset`. The licence is in `mobile/assets/licenses`.

- Pick a weight through `typography`, never with `fontWeight`. On Android a variable font shows only its default weight, and `fontWeight` next to a named file gives a fake bold.
- One big figure per screen (`money`, 42). Section titles are `heading` (17), rows are `bodyStrong` over `caption`.
- Money uses tabular figures and a non-breaking space after the currency ("Rs 1,400"). Dates read "8 Dec".

## Building blocks

| Piece | Rule |
|---|---|
| Header | One line: screen name, then up to two icons. Every header has the same height. |
| List row | `List.tsx` is the only row: picture, name with one line under it, amount on the right. Rows are split by hairlines, not boxed. |
| Section | Title, optional count or total, optional one-line note. |
| Button | Pill. Purple for the main action, tinted with a border for the second one. |
| Segmented control | The chosen part is a filled purple pill, so it does not depend on a faint tint. |
| Toggle | Only for settings that are on or off. On is a filled track, off is an outline with a small grey thumb. |
| Cancel | Always a button that opens the cancel sheet. Never a switch. |
| Steps | White circle with a purple ring and a purple number. |
| Bottom sheet | For a short choice or a confirmation. |

Touch targets are at least 48 dp. Text can grow with the phone's text size setting.

## Screens

- **Home** starts with what is left to pay this month. Next charges can be shown as a list or as a calendar, and the app remembers the choice.
- **Subscriptions** is grouped by category under one bar that shows each category's share.
- **Scan and review** is one flow: how to get the file, reading, then one list with ticks. Steady charges start ticked. Doubtful ones say why and start unticked.
- **Cards** puts services that can charge again first, then one-off shops. "This month" and "Next month" show what was paid and what is due.
- **Savings** puts money saved first. XP, levels and badges appear only here and in the celebration after a cancellation.
- **Alerts** lists what needs action. Phone reminders are set in Settings: a week, 3 days, a day before, or the same day, in any combination.
- **Sign up** asks for the email and a password, then for the 6-digit code from the email on its own screen. The sixth digit sends it.
- **Update** takes the place of the whole app while Google Play has a newer version, as banking apps do. It has one button and no way past it.
- **Settings** is grouped, with "Delete my account" last, in red, with a warning icon.
- **Pro** leads with what this user cannot see yet, using their own numbers.

Google Play's rating window opens on its own, at most once for each version and once a month: after a cancellation is celebrated, or on opening the app from the third day of use. Never ask a question before it, and never open it from a button. "Rate CardSweep" in Settings opens the Play page instead.

Ads show only on the free plan: a banner above the tab bar, and a full-screen ad after a scan is saved or a subscription is added.

## Icon, mascot and logos

- The app icon is approved artwork. Never redraw it. Change the source file and run `scripts/build_icons.py`.
- `Mascot` is a card with a face and a sweep ring: happy for good news and first steps, sleepy for nothing to show, celebrating after a cancellation.
- Service logos are bundled in `mobile/assets/logos`, one file per catalog service, fetched with `scripts/fetch_logos.py`. Nothing is downloaded while the app runs. A service without a logo shows an icon for its category. Settings states that CardSweep is not affiliated with these services.

## Motion

Motion shows that something arrived or changed: notifications on Welcome, the light passing over the statement on Scan, counting totals, and confetti after a cancellation. Control feedback takes 150 to 320 ms. With "reduce motion" on, the final state shows at once. Always set `mass` on Reanimated springs.

## Words

- Short, plain sentences. Say what happens next: "Your next scan confirms it."
- A button names its action: "Add 3 subscriptions", not "Continue".
- An error says what went wrong and offers the way out. A file that was not sent is not a file that could not be read.
- Never invent user counts, ratings or savings. Mark sample content as a sample.

## Before shipping a screen

Look at it on a phone or emulator in both themes: loading, empty, error and full states, large text, long names and long amounts, and both Android navigation styles.
