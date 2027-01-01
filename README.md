# HisabNikash v2 (হিসাবনিকাশ)

Offline-first personal finance & daily expense tracker designed for Bangladeshi Taka (`৳` / BDT) — built with **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Capacitor 7** for Android.

[![Release v2.0.0](https://img.shields.io/badge/Release-v2.0.0_APK-064E3B?style=flat-square&logo=android&logoColor=white)](https://github.com/Tanan-Hossen/tanans-finance-app/releases/tag/v2.0.0)
[![Offline First](https://img.shields.io/badge/Permissions-No_Internet-2B3137?style=flat-square)](android/app/src/main/AndroidManifest.xml)
[![Version](https://img.shields.io/badge/Version-2.0.0-2B3137?style=flat-square)](package.json)

---

## Overview

Most finance apps either lock basic budgeting behind subscriptions or require cloud accounts and intrusive permissions. **HisabNikash v2** is a lightweight, privacy-first daily expense and income tracker tailored for students and everyday users in Bangladesh—supporting both **English** and **বাংলা** (including optional Bengali numerals), local payment methods (**Cash**, **bKash**, **Nagad**, **Bank**, **Card**), and 100% offline storage on the device.

---

## Download Android APK

Get the signed Android release APK (`com.hisabnikash.v2`, `v2.0.0`, ~2.7 MB) directly from GitHub Releases:

- **[Download HisabNikash v2.0.0 APK](https://github.com/Tanan-Hossen/tanans-finance-app/releases/tag/v2.0.0)**
- **Requirements:** Android 6.0 (API 23) or higher
- **Privacy note:** `android.permission.INTERNET` is explicitly removed in [`AndroidManifest.xml`](android/app/src/main/AndroidManifest.xml) (`tools:node="remove"`), with `allowBackup="false"` and `usesCleartextTraffic="false"`. All financial records stay strictly on your device.

---

## Tech Stack

- **Frontend:** React 19, TypeScript 5.8, Vite 6
- **Styling & UI:** Tailwind CSS v4, Lucide Icons, Motion, custom Liquid Glass dark/light themes
- **Data Visualization:** Recharts (donut breakdown, 6-month income vs. expense, daily spend trend, cumulative budget curve)
- **Android Packaging:** Capacitor 7 (`@capacitor/android`, `app`, `filesystem`, `haptics`, `share`, `splash-screen`, `status-bar`)
- **Storage & Backup:** Offline local store (`useSyncExternalStore`) with legacy v1 migration, UTF-8 BOM CSV export, and JSON backup/restore via native Android Share sheet

---

## Key Features

- **Quick Entry & Payment Tags:** Floating Liquid Glass navigation bar with a Quick Add (`+`) sheet for fast Income/Expense logging across Cash, bKash, Nagad, Bank, and Card.
- **Monthly Dashboard & Alerts:** Balance hero card, savings rate calculation, and configurable budget threshold alerts (default 80%).
- **Budgets & Recurring Rules:** Per-category and overall monthly budgets with cumulative spending chart, plus automated Daily / Weekly / Monthly / Yearly recurring entries.
- **Visual Reports:** Category donut chart, 6-month Income vs. Expense comparison, and daily spend trend powered by Recharts.
- **Search, Filters & Undo:** Full transaction search, multi-filter, sorting, inline editing, and delete with **Undo** toast recovery.
- **Bilingual & Customizable:** Full **English / বাংলা** interface, optional Bengali numerals, custom categories (EN/BN labels, icons, colors), Light & Dark themes, and Excel-safe CSV + JSON backup/restore.

---

## How I Built It / What I Learned

I built HisabNikash v2 as a hybrid web-to-native Android app using React 19, TypeScript, and Capacitor 7 so I could iterate quickly on responsive UI and Recharts visualizations while still delivering a real, installable Android APK (`R8` minification + resource shrinking enabled). State management uses React's `useSyncExternalStore` backed by versioned local storage with automatic migration from v1 (`hishabnikash_data_v1`). A core engineering trade-off was keeping the app **strictly offline-first**—explicitly stripping `INTERNET` permission in the Android manifest and keeping release signing credentials outside the repository (`~/.hisabnikash-signing/key.properties`). That eliminates cloud costs and privacy concerns while requiring reliable local CSV/JSON export flows through Capacitor's Filesystem and Share plugins so users never lose their data.

---

## How to Run Locally

### Web Development
```bash
npm install
npm run dev          # Starts Vite dev server at http://localhost:3000
npm run typecheck    # Type-checks with tsc --noEmit
npm run build        # Production web build into dist/
```

### Android Build (requires Android Studio / SDK & JDK)
```bash
npm run cap:build    # Runs vite build && npx cap sync android
cd android
./gradlew assembleDebug
```

> Release signing expects `~/.hisabnikash-signing/key.properties` outside the repository; debug builds work out of the box with no signing file needed.

---

## Screenshots / Demo

> _Screenshots coming soon — Home dashboard, Quick Add modal, Budget & Reports charts, and বাংলা Dark/Light mode previews will be added here._

---

## Future Improvements

- Optional biometric / PIN lock screen for added device-level privacy.
- Home screen quick-add widget for one-tap expense logging.
- Automated unit tests for recurrence scheduling, budget rollups, and CSV/JSON import validation.
