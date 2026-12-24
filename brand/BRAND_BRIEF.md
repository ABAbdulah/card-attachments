# CardSweep brand brief

This folder holds the approved CardSweep identity: the brief below, the
approved icon artwork and every icon size built from it. Use it for the app
redesign, the store listing and the promotional video.

## Status (22 December 2026)

| Item | State |
|---|---|
| App icon (Concept 1, card and sweep) | Approved and in the app: Android launcher, Android 12+ splash, iOS, Play Store, welcome screen |
| Colour palette | Fixed, see section 2 |
| App UI redesign (sections 4, 5, 7) | Built on 24 December 2026. See `DESIGN.md` and `design/ui-decisions.md` |
| Cinematic video (section 6) | Not started |

## Icon assets

All of these are built by `python scripts/build_icons.py` from
`brand/icon/source/cardsweep-icon-approved.png`, the approved artwork. To change
the icon, replace that file and run the script again. Do not edit the outputs
by hand.

| File | Use |
|---|---|
| `icon/cardsweep-icon-1024.png` | Master: full square, no transparency. iOS and store |
| `icon/cardsweep-icon-512.png` | Play Store icon (also in `mobile/assets/store/`) |
| `icon/cardsweep-icon-192.png`, `-48.png` | Small previews |
| `icon/cardsweep-icon-rounded-1024.png` | Rounded square on transparency: decks, site, video end card |
| `icon/cardsweep-icon-circle-512.png` | Circular-mask preview, as Android launchers show it |
| `icon/cardsweep-icon-themed-preview-512.png` | Android 13+ themed (one-colour) preview |
| `icon/cardsweep-mark-transparent-1024.png` | Card and sweep alone on transparency: compositing in the video |
| `icon/cardsweep-background-1024.png` | The icon's violet gradient alone |
| `icon/android/ic_launcher_*-432.png` | Adaptive icon layers: foreground, background, monochrome |

The icon background is a diagonal gradient from #33116F (top left) to #1A0148
(bottom right), centre #250860. It is more saturated than Deep Violet Ink
(#1E1745). The icon is the source of truth for the icon itself. Whether app
surfaces follow the icon violet or #1E1745 is still to be decided.

Not built yet: the horizontal logo lockup (icon plus "CardSweep" wordmark) as a
standalone file. The app shows it on the welcome screen with live text.

---

# CardSweep — Complete Brand Identity, App UI & Cinematic Video Implementation Brief

Act as a senior product designer, fintech brand strategist, frontend engineer, and motion-design director.

Your task is to bring **CardSweep** to a polished, production-ready visual identity across the mobile application, marketing assets, and a cinematic promotional video.

Do not treat this as a generic fintech redesign. Follow the brand direction and specifications below.

---

# 1. Product Overview

**Product:** CardSweep

**Category:** Personal Finance / Subscription Management / Fintech

**Core purpose:**

CardSweep helps users identify and manage recurring subscriptions and payments by analysing their financial statements.

The product should communicate three primary benefits:

1. Finds subscriptions and recurring payments.
2. Reminds users before their next renewal.
3. Helps users identify and cancel subscriptions they no longer use.

**Core brand message:**

"Take control of what you pay for."

Supporting message:

"Find your subscriptions. Get ahead of renewals. Stop paying for what you don't use."

The application should feel trustworthy, intelligent, secure, calm, and premium.

---

# 2. Official Brand Identity

## Brand personality

- Premium fintech.
- Modern and intelligent.
- Trustworthy and secure.
- Friendly without being childish.
- Minimal but not empty.
- Confident without looking aggressive.
- Professional enough for a serious financial product.

Avoid generic banking-dashboard aesthetics and overused AI-generated visual styles.

## Official colour palette

Use these exact HEX values throughout the application.

| Colour | HEX | Usage |
|---|---|---|
| Deep Violet Ink | #1E1745 | Primary dark surfaces, headings, dark backgrounds |
| Brand Purple | #6F50D1 | Primary brand colour, buttons, active states |
| Light Lavender | #F3EEFF | Light backgrounds, cards, subtle surfaces |
| Peach Accent | #FFB88A | Highlights, visual accents, important indicators |
| White | #FFFFFF | Primary light surfaces and contrast |
| Dark Text | #211C35 | Main text on light surfaces |
| Muted Text | #817B91 | Secondary text and descriptions |

### Colour usage rules

- Deep Violet Ink should establish the brand's identity.
- Brand Purple should be used for primary actions and important interactive elements.
- Light Lavender should provide breathing room and soft visual contrast.
- Peach Accent should be used sparingly to draw attention.
- Do not introduce random colours that conflict with this palette.
- Do not use excessive gradients.
- Avoid glossy, metallic, neon, or glassmorphism effects.
- Maintain WCAG-friendly text contrast.

If semantic colours are required for success, warning, or error states, use restrained accessible variations without changing the core brand palette.

---

# 3. Official App Icon Direction

The selected and approved concept is:

**Concept 1 — Payment Card + Sweep**

The icon represents a payment card being swept clean, revealing and highlighting hidden recurring charges.

Visual characteristics:

- Deep violet background.
- A clean, recognisable payment-card shape.
- Light lavender card surface.
- Brand purple card details.
- Peach-orange sweeping motion.
- Bold, simple geometry.
- Clear visual hierarchy.
- Flat vector appearance.

### Strict icon rules

- Do not redesign the icon into a different concept.
- Do not add letters, text, currency symbols, or numbers.
- Do not add mascots or unnecessary decorations.
- No glossy 3D effects.
- No heavy shadows.
- No metallic effects.
- No excessive gradients.
- No thin details that disappear at small sizes.

The icon must remain recognisable at 48 × 48 pixels.

Use the supplied approved CardSweep icon artwork as the source of truth. Do not approximate it if the original asset is available.

### Icon export requirements

Prepare the following assets:

- 1024 × 1024 PNG master icon.
- 512 × 512 PNG preview.
- 192 × 192 PNG.
- 48 × 48 PNG preview.
- Android adaptive icon foreground and background.
- Monochrome Android themed icon.
- Circular-mask preview.
- Transparent-background artwork where appropriate.

Do not stretch the original artwork or distort its proportions.

---

# 4. Application UI/UX Redesign

First inspect the entire existing application.

Understand:

- Current technology stack.
- Existing component structure.
- Navigation architecture.
- Authentication flow.
- Existing API integrations.
- Data models.
- Existing functionality.
- Current screens and user journeys.

Then implement the brand identity consistently.

### Design direction

The application should feel like a premium modern fintech product.

Use:

- Consistent spacing.
- Strong typography hierarchy.
- Rounded but controlled card geometry.
- Subtle borders.
- Soft, restrained shadows where needed.
- Clear visual separation between sections.
- High-quality iconography.
- Consistent button styles.
- Carefully designed empty, loading, and error states.

Avoid:

- Overcrowded dashboards.
- Excessive cards.
- Random gradients.
- Too many colours.
- Unnecessary animations.
- Generic AI-generated dashboard layouts.
- Inconsistent spacing and typography.

### Important screens to review

1. Splash screen.
2. Onboarding.
3. Authentication.
4. Main dashboard.
5. Subscription list.
6. Subscription details.
7. Upcoming renewals.
8. Spending overview.
9. Statement upload and analysis.
10. Notifications and reminders.
11. Settings and account management.

Do not invent features that are not supported by the existing product. Improve the presentation and usability of existing functionality.

### Dashboard direction

The dashboard should immediately communicate:

- Total recurring subscription spending.
- Upcoming renewals.
- Active subscriptions.
- Potentially unused subscriptions.
- Recent subscription activity.

Use clear data visualisation and prioritise information that helps users make decisions.

### Typography

Use a modern, highly readable sans-serif typeface.

Recommended options:

- Inter.
- Manrope.
- Plus Jakarta Sans.

Use one primary font family consistently unless the existing platform has a strong technical reason not to.

---

# 5. Motion & Interaction Design

Use motion to improve usability, not simply to make the application look animated.

Recommended interactions:

- Smooth screen transitions.
- Subtle button feedback.
- Animated subscription cards.
- Gentle progress indicators during statement analysis.
- Small confirmation animations.
- Clear visual feedback when a subscription is detected.
- Smooth chart transitions.

Motion should feel premium, controlled, and responsive.

Avoid excessive bouncing, cartoon-like effects, and distracting animations.

Respect reduced-motion accessibility settings.

---

# 6. Cinematic CardSweep Brand Video

Create a premium cinematic promotional video for CardSweep.

This should look like a professional fintech product advertisement, not a basic app walkthrough or generic AI slideshow.

## Creative direction

**Theme:** Take control of your subscriptions.

**Visual identity:** Deep violet, purple, light lavender, and peach.

**Mood:** Cinematic, premium, intelligent, confident, modern.

**Format:**

- Primary: 16:9 landscape.
- Resolution: 4K UHD (3840 × 2160).
- Frame rate: 24 FPS.
- Duration: Approximately 30–40 seconds.
- Also prepare a 9:16 vertical adaptation for social media.

## Storyboard

### Scene 1 — The hidden problem (0–6 seconds)

A dark, cinematic environment.

A person is reviewing their financial activity on a laptop or smartphone. Small recurring charges appear subtly across the scene.

The atmosphere should communicate that people often lose track of subscriptions.

On-screen text:

"Small payments. Every month."

### Scene 2 — The problem becomes visible (6–12 seconds)

Recurring payment notifications and subscription charges begin appearing in a clean, visually controlled sequence.

Use elegant motion graphics, not clutter.

The camera moves through the visual environment as the recurring charges become apparent.

On-screen text:

"How many subscriptions are you paying for?"

### Scene 3 — CardSweep enters (12–19 seconds)

Introduce the CardSweep app.

Use the official CardSweep icon and exact brand colours.

A beautiful sweeping motion transitions the scene from the dark problem state into the clean CardSweep brand environment.

The payment-card-inspired visual identity should be central.

On-screen text:

"Meet CardSweep."

### Scene 4 — Product demonstration (19–29 seconds)

Show polished, realistic application screens.

Demonstrate:

- Discovering subscriptions.
- Viewing recurring payments.
- Seeing upcoming renewals.
- Identifying subscriptions that may no longer be needed.

Use actual screenshots or accurate UI renders from the application.

Do not fabricate product features or show fake integrations.

On-screen text:

"Discover. Track. Take control."

### Scene 5 — Brand reveal (29–40 seconds)

Transition into a premium deep-violet background.

Place the official CardSweep icon prominently in the centre.

Show the CardSweep wordmark.

Use subtle peach and purple motion accents.

Final text:

"Take control of what you pay for."

Supporting text:

"CardSweep — Your subscriptions, under control."

End with a clean logo reveal and a subtle sound-design finish.

## Video production requirements

- Cinematic camera movement.
- Premium lighting.
- Smooth transitions.
- Controlled motion graphics.
- High-quality sound design.
- Subtle electronic ambient music.
- Professional typography.
- Consistent brand colours.
- No random visual styles between scenes.
- No distorted app interfaces.
- No misspelled brand name.
- No invented testimonials or statistics.
- No fabricated financial claims.

The official icon must be used in the final logo reveal.

If the video generation tool cannot create accurate application interfaces, create the cinematic background footage separately and composite real application screenshots into the video during editing.

---

# 7. Technical Implementation Rules

Before making any changes:

1. Inspect the repository.
2. Identify the framework and current architecture.
3. Identify existing design tokens and reusable components.
4. Identify screens that need visual updates.
5. Prepare a short implementation plan.

Then:

- Implement reusable colour tokens.
- Implement consistent typography tokens.
- Update existing components instead of duplicating them.
- Preserve existing API integrations.
- Preserve authentication and business logic.
- Do not remove working functionality.
- Ensure responsiveness.
- Test all affected screens.
- Check accessibility and contrast.
- Verify dark and light surfaces.
- Check the application at different screen sizes.

Do not perform a complete architectural rewrite unless there is a clear technical reason.

---

# 8. Deliverables

I expect the following:

### Application

- Consistent CardSweep visual identity.
- Updated screens and reusable components.
- Centralised design tokens.
- Responsive layouts.
- Proper interaction states.
- No regressions in existing functionality.

### Brand assets

- Official app icon.
- App icon size variations.
- Android adaptive icon assets.
- Monochrome icon.
- Horizontal CardSweep logo lockup.
- Brand colour reference.

### Cinematic video

- 4K landscape master.
- 9:16 social media version.
- Final logo reveal.
- Consistent brand identity throughout.

### Documentation

Provide a summary of:

- Files changed.
- Components updated.
- Design tokens introduced.
- Assets created.
- Video assets generated.
- Tests performed.
- Any remaining limitations.

---

# 9. Final Direction

The most important requirement is consistency.

CardSweep should look like one carefully designed fintech brand across its app icon, application interface, marketing materials, and cinematic video.

The icon is already approved. The colour palette is fixed.

Do not change the brand direction without asking.

Do not sacrifice usability for aesthetics.

Do not generate a generic dashboard.

Build something that looks like a serious, polished fintech product that could compete with established subscription-management applications.

**Start by inspecting the existing codebase. Do not modify anything until you understand the current implementation and have presented a concise implementation plan.**
