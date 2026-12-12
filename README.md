<div align="center">

<img src="docs/icon.png" alt="Stash icon" width="120" height="120" />

# 🎯 Stash

**Save toward several goals at once, see what it takes and celebrate milestones.**

![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-on--device-003B57?logo=sqlite&logoColor=white) ![Offline](https://img.shields.io/badge/100%25-offline-2ea44f) ![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-lightgrey)

</div>

---

Stash turns big plans into small, doable steps. Whether you are saving for a car, a new phone, an emergency fund, a trip, a wedding or a home, create a goal, log what you put aside and Stash shows how far you have come and what it will take to get there. No account and no internet connection needed.

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/1-goals.png" alt="Goals" width="220"/><br/><sub><b>Goals</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/2-goal-detail.png" alt="Goal Detail" width="220"/><br/><sub><b>Goal Detail</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/3-history.png" alt="History" width="220"/><br/><sub><b>History</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/4-stats.png" alt="Stats" width="220"/><br/><sub><b>Stats</b></sub></td>
  </tr>
</table>

## ✨ Highlights

- Save toward several goals at the same time, each with its own target, currency, optional target date, icon and color
- Ready-made goal templates: car, phone, emergency fund, travel, wedding and house
- Goal details with a progress ring, saved and remaining amounts and 25%, 50%, 75% and 100% milestone badges
- See how much you need to put aside per day, week or month to reach the target date
- An estimated completion date based on your recent saving pace
- Log deposits and withdrawals with quick-amount chips; edit or delete any entry
- Animated celebrations when you cross a milestone, and goals marked "Completed" automatically when you reach the target
- Encouraging messages that change as you progress

## 🔒 Privacy first

- **No account, no sign-up.** Open the app and start.
- **No internet required.** Everything is stored and computed on the device.
- **No ads, no trackers, no analytics.**
- Privacy policy: <https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.stash/>

## Features

- **Onboarding** with default-currency selection.
- **Dashboard:** total saved toward all goals, in-progress goals with progress bars, a completed section, an archived section that you can show or hide, popular goal templates and example data.
- **Create / edit goal:** name (templates: Buy a car, New phone, Emergency fund, Travel, Wedding, House), target amount, currency (locked once there are transactions), optional target date, description, icon and color.
- **Goal details:** progress ring, saved and remaining amounts, 25/50/75/100% milestone badges, a motivational message that changes with progress, the **required saving per day, week and month** to hit the target date (rounded up so following the plan always reaches it), an **estimated completion date** from your recent saving pace (last 90 days, starting at the first deposit), full history, archive and delete.
- **Deposits and withdrawals:** add, edit and delete entries with quick-amount chips. Withdrawals can't exceed the saved amount, and edits that would leave a negative balance are blocked.
- **Celebrations:** crossing a milestone shows an animated celebration. Goals switch to "Completed" automatically when the target is reached and reopen if a withdrawal drops them below it.
- **Deposit history:** every entry across goals, filtered by goal and type.
- **Statistics:** total saved, net this month, average deposit, monthly pace, goals reached, a six-month net-saving chart and progress per goal.

Amounts are your own records and are never treated as real bank balances.

## Data model (SQLite)

| Table | Columns |
| --- | --- |
| `goals` | id, name, description, target_amount, currency, target_date, icon, color, status (`active`/`completed`/`archived`), completed_at, created_at |
| `goal_transactions` | id, goal_id, amount (> 0), type (`deposit`/`withdrawal`), date, notes, created_at |

Templates, motivational messages and milestone texts live in `src/data/content.json`.

## Tests

`src/features/__tests__/goals.test.ts` covers net progress and clamping, required saving with round-up and overdue handling, recent saving rate (window start and exclusion), completion estimates, milestone crossing, over-withdrawal validation and motivation bands.

## Native permissions

None.

## Getting started

Requirements: Node.js 20+ and npm. For a phone, install **Expo Go** or build a development client (see below).

```bash
npm install
npm start            # starts the Expo dev server; press a (Android) or i (iOS)
```

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm start` | Start the Metro dev server |
| `npm run android` / `npm run ios` | Start and open on a device or emulator |
| `npm run typecheck` | `tsc --noEmit` with strict mode |
| `npm test` | Run the Jest unit tests |

### Production builds

The project uses Continuous Native Generation (no committed `ios/` or `android/` folders).

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
# or build locally (requires Android Studio / Xcode):
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

Run `npx eas-cli@latest build:configure` once to create `eas.json`. The bundle identifiers in `app.json` (`com.offline.*`) are placeholders, so change them to your own before publishing.

## Offline guarantee

- No backend, no accounts, no analytics, no network requests anywhere in the code.
- All data lives on the device (SQLite and/or AsyncStorage). Static content ships as JSON in `src/data/`.
- Exports go through the operating system's share sheet; the app itself never uploads anything.
- The test for this: put the device in airplane mode and use the app normally.

## Architecture

```
src/
  app/            Expo Router screens (file-based routes). Only UI + wiring.
  components/
    ui/           Design-system kit: Text, Card, Button, fields, pickers, charts, onboarding…
    AppProviders  Safe area, theme, navigation theme, status bar
  hooks/          React hooks (data loading on focus, persisted preferences, settings)
  services/       Side-effects: notifications, sharing/export, domain services
  db/             SQLite schema, versioned migrations (PRAGMA user_version) and repositories
  features/       Pure business logic (no React, no I/O) + unit tests
  lib/            Pure utilities: money (integer minor units), dates (timezone-safe day keys), CSV, ids, validation
  types/          Domain models
  constants/      App identity, icon sets and other constants
  data/           Static JSON content
  theme/          Design tokens (colors for light/dark, spacing, radius, typography) and ThemeProvider
```

Principles:

- **Business logic is pure and tested.** Screens call repositories/services; calculations live in `src/features` and `src/lib`.
- **Money is stored as integers** in minor units (cents) and formatted only for display.
- **Dates are local calendar days** (`YYYY-MM-DD`). Day arithmetic happens in UTC on those keys, so daylight-saving changes and time zones never shift a day.
- **Light and dark mode** follow the system by default and can be overridden in Settings.
- **Accessibility:** every interactive element has a role and label; touch targets are at least 44pt; charts carry text descriptions.

## Shared dependencies

| Package | Why |
| --- | --- |
| `expo`, `react`, `react-native` | Runtime |
| `expo-router`, `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` | Navigation |
| `expo-sqlite` | Structured local database |
| `@react-native-async-storage/async-storage` | Small preferences (theme, currency, onboarding flag) |
| `expo-notifications` | Local (on-device) scheduled notifications. No push service is used |
| `expo-file-system`, `expo-sharing` | Writing export files and opening the share sheet |
| `react-native-svg` | Charts and rings |
| `@expo/vector-icons` | Icons |
| `expo-haptics` | Subtle tap feedback |
| `expo-clipboard` | Copy to clipboard |
| `expo-status-bar`, `expo-constants`, `expo-linking`, `expo-font`, `expo-splash-screen` | Standard Expo app plumbing |
| `jest`, `babel-jest`, `@types/jest` (dev) | Unit tests |

Packages an app doesn't use have been removed from its `package.json`.

## Verification performed

- `npm run typecheck`: passes with `strict` and `noUncheckedIndexedAccess`
- `npm test`: all suites pass
- `npx expo export --platform android`: bundles successfully with networking disabled (`EXPO_OFFLINE=1`)
- Screens were rendered and exercised in a headless browser (light and dark) to check for runtime errors.

---

<div align="center">

**Stash** v1.0.0 · `com.mostafasultan.stash` · Built with Expo + React Native + TypeScript

Made by [Mostafa Sultan](https://github.com/mostafa-sultan7)

</div>
