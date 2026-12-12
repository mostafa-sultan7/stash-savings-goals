# Stash

Stash is a savings goal tracker. Make a goal (car, phone, trip, emergency fund), log what you put aside, and it tells you how much you need per day, week or month to hit the target date. There's a small celebration when you pass 25/50/75/100%, which is more motivating than I expected.

<p align="center">
  <img src="docs/screenshots/1-goals.png" width="200" alt="Goals" />
  <img src="docs/screenshots/2-goal-detail.png" width="200" alt="Goal detail" />
  <img src="docs/screenshots/3-history.png" width="200" alt="History" />
  <img src="docs/screenshots/4-stats.png" width="200" alt="Stats" />
</p>

## Features

- Multiple goals with their own target, currency, date, icon and color
- Templates for common goals
- Progress ring with milestone badges
- Required saving per day / week / month
- Estimated finish date based on your recent pace
- Deposits and withdrawals, editable
- Stats with a 6 month chart

It works fully offline. No account, no ads, no analytics, and nothing gets uploaded anywhere.

## Running it

You need Node 20+.

```bash
npm install
npx expo start
```

Then press `a` to open it on an Android emulator, or scan the QR code with Expo Go.

To run the tests:

```bash
npm test
npm run typecheck
```

For a release build: `npx expo prebuild` and then `npx expo run:android --variant release`, or use EAS Build.

## Built with

Expo + React Native, TypeScript, Expo Router, SQLite (expo-sqlite).

```
src/
  app/         screens (Expo Router)
  components/  UI components
  db/          SQLite schema and queries
  features/    business logic + tests
  lib/         helpers (money, dates, ...)
  data/        static JSON content
```

## A few notes

- The estimated finish date uses the average of the last 90 days of deposits, not the whole history, so it reacts when your pace changes.

## Privacy

Privacy policy: https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.stash/
