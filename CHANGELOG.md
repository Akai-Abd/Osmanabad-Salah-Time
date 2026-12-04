# Changelog

All notable changes to **Osmanabad Salah Time** are documented in this file.

## [1.0.5] - 2026-12-05

### Changed
- **App Logo & Icons:** Replaced all PWA/web icons (`public/icons/*.png`) and Android launcher icons (`flutter_app/android/app/src/main/res/mipmap-*/ic_launcher.png`) with the new mihrab, mosque dome, crescent, and 5-prayer-dots logo.
- **Service Worker Cache:** Bumped cache key to `salah-v7` (`public/sw.js`) so offline PWA clients pick up the updated icons.

## [1.0.4] - 2026-12-04

### Fixed
- **July 29–31 Asr Timings:** Corrected Osmanabad base Asr timings for July 29 (`5:03` → `5:02`), July 30 (`5:03` → `5:02`), and July 31 (`5:02` → `5:01`) across the schedule data (`src/data/prayerTimes.js`), all monthly poster images (`public/timetable/{en,hi,ur}/7.jpg`), and all downloadable PDFs (`public/timetable/namaz-waqt-{en,hi,ur}.pdf`).
- **Service Worker Cache:** Bumped cache key to `salah-v6` (`public/sw.js`) so offline clients pick up the updated schedule and timetable assets.

### Docs & Release
- **README Credits:** Added centered author credit and copyright notice to `README.md`, and updated version badges/metadata to `v1.0.4` (`1.0.4+5`).

## [1.0.3] - 2026-12-03

### Fixed
- **Android OTA Update Dialog:** Reset downloading state on permission denial or download errors so the `Later` / `Update Now` buttons remain usable (`flutter_app/lib/updater.dart`).
- **Android PDF Opening:** Intercept `.pdf` links inside the WebView and open bundled English, Hindi, and Urdu timetables via Android `FileProvider` and native `ACTION_VIEW` chooser (`flutter_app/lib/main.dart`, `MainActivity.kt`).
- **PWA Update Check:** Use semver comparison (`remote > current`) instead of `!==`, avoid wiping offline caches when no new Service Worker is waiting, and localize update status messages (`src/components/Settings.jsx`).
- **Poster Zoom Viewer:** Guard `clamp()` against null refs when closing mid-gesture (`src/components/Images.jsx`).
- **Hijri Calendar Boundary:** Cap month length at 30 days using Hijri month changes so fallback transitions never produce a 31-day month (`src/components/Calendar.jsx`).
- **Home Memo & Timer:** Pass village offset into `getTimesFor()` / `useMemo` dependencies and align clock ticks to minute boundaries (`src/pages/Home.jsx`, `src/utils/times.js`).
- **Service Worker Cache:** Bump cache key to `salah-v5` (`public/sw.js`).

### Added & Improved (Osmanabad District)
- **Ramadan Highlights:** Show localized `Sehri ends` and `Iftar` badges on Fajr and Maghrib during Hijri month 9 (`src/pages/Home.jsx`, `src/components/PrayerCard.jsx`).
- **Exact Ishraq & Sunset Guidance:** Display the village-adjusted Ishraq start time in the Ishraq note and clarify Nafl/Qaza vs today's Asr before sunset (`src/utils/periods.js`, `src/data/translations.js`).
- **Poster & PDF City-Time Notice:** Show a clear hint when a village with a non-zero offset is selected so users know posters/PDFs reflect Osmanabad City (`0m`) base time (`src/components/Images.jsx`).
- **Interactive Hijri Calendar:** Tap any date cell to inspect that day's prayer times on Home, plus a `Today` reset button when browsing other months (`src/components/Calendar.jsx`, `src/App.jsx`).
- **Android Native Polish:** Sync Android status bar color and native OTA prompt language (`en`/`hi`/`ur`) with web preferences, add `key.properties` release signing support, and restrict WebView debugging to debug builds.
- **Remote Hilal Overrides:** Support optional `hijri_starts` updates cached in `localStorage` from `version.json` (`src/utils/hijri.js`).
- **Accessibility & Tests:** Allow pinch-zoom in viewport (`index.html`) and add zero-dependency `npm test` checks (`tests/core.test.mjs`).

## [1.0.2] - 2026-11-12

### Added
- 3 dark themes: Emerald Green Dark, Desert Gold Dark, and Classic Maroon Dark.
- Cloudflare Workers static-assets deployment (`wrangler.jsonc`).
- Improved web update checker with Service Worker support and `version.json`.
- Android `OtaUpdateFileProvider` and `filepaths.xml` configuration for in-app APK installer.

## [1.0.1] - 2026-11-10

### Added
- In-app Android OTA update checker (`ota_update`, `package_info_plus`) and manual Settings check.

## [1.0.0] - 2026-11-09

### Added
- Initial PWA and Flutter Android release for Osmanabad district prayer times, 15 locality offsets, forbidden-time alerts, Hijri calendar, and trilingual (English, Hindi, Urdu) monthly timetables.
