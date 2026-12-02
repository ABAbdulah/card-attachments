# CardSweep design guide

A premium, friendly subscription tracker that feels like a calm indigo night. Warm serif type, a small card mascot, and arriving renewal notices give the welcome screen a specific character. The Juney reference informed the atmosphere only; its identity, layouts, artwork, and copy are not used.

## Colour: 60 / 30 / 10

| Share | Role | Dark | Light |
|---|---|---|---|
| 60% | Canvas | `#14102B` | `#F3EEFF` |
| 30% | Raised / card | `#1E1745` to `#282046` | `#FFFFFF` / `#EBE4F8` |
| 10% | Action / key figures | Cream `#FBF6EC` | Deep indigo `#1E1745` |
| Accent | Selected state | Purple `#7C5CE6` | Purple `#6F50D1` |
| Accent | Reward / signature glow | Peach `#FFB88A` | Peach `#FFB88A` |
| Semantic | Saved | Green `#55C99B` | Green `#096B56` |
| Semantic | Destructive | Red `#FF8585` | Red `#A92E39` |

Dark surfaces approximate 6?10% white over indigo. Thin borders use 12% white. Cream text and muted lavender are checked for AA contrast; the phone illustration has its own always-dark lock screen so its cream clock remains legible in either app theme. The light palette follows the same role split and follows the device appearance setting.

## Type

- **Fraunces** variable: screen headlines, welcome wordmark, totals.
- **Nunito Sans** variable: controls, body, merchant rows, captions.
- Both fonts are bundled under `mobile/assets/fonts`, linked with `npx react-native-asset`; their SIL OFL notices are in `mobile/assets/licenses`.
- Use tabular numerals for money. Text supports a 2? font multiplier.

## Shape and layout

- The welcome screen leads with the CardSweep mascot and wordmark, a specific short headline, a 9:19.5 animated phone, one sample disclaimer, and two sign-in actions.
- Home leads with the monthly due amount, a compact setup line and sheet, three next renewals, one review banner, and one slim reward strip.
- Lists use hairlines. Surfaces use deep translucent-looking purple fills and a quiet 12% border. Buttons are cream pills in dark mode; cards are not all separate white boxes.
- Use radial SVG light behind selected headlines and the phone only. Keep it subtle and cheap; no linear purple-pink gradients or blur filters.
- The four-tab structure is unchanged. The bottom bar height includes the device bottom inset.

## Mascot and merchant marks

The CardSweep mascot is a card with eyes, a smile, and a sweeping ring. `Mascot` supports happy, sleepy, and celebrating expressions and appears on Welcome, empty states, rewards, and the app icon. Merchant SVGs are bundled offline from Simple Icons under CC0 in `mobile/assets/brands`; a React Native SVG path registry renders them without network access. Unavailable marks fall back to API-coloured initials.

## Motion

Motion explains arrival or change. Welcome notifications enter on a UI-thread shared value with a spring-like drop, push older notices down, then leave upward. The loop pauses when the screen is unfocused or the app backgrounds. Reduced motion shows a static three-notification state. Use short 150?300ms feedback for controls; do not add decorative movement elsewhere.

## Do / don't

**Do** keep financial facts easy to scan, keep sample values explicitly illustrative, use real merchant identities where available, preserve privacy and cancellation wording, and retain accessibility labels, 48dp targets, reduce-motion support, and light/dark contrast.

**Don't** invent user counts or social proof, copy the reference brand, fetch logos at runtime, use emoji, introduce extra accent colours, use gradients between purple and pink, or stack generic icon-heading-caption triplets.

## Review checklist

Check Welcome, sign-in, onboarding, Home, Subscriptions, Review, Cards, Progress, Settings, Alerts, Paywall, empty/loading/error states, toasts and celebration in both themes. Check both Android three-button and gesture navigation, large text, line wrapping, contrast, and notification animation frames.
