# Changelog

All notable changes to **বিসমিল্লাহ টেলিকম — স্টক ও ইনভেন্টরি** will be documented in this file.

## [v2.1.4] - 2026-12-24
### Fixed (Mobile Layout & Visual Polish)
- **Count Tab Item Rows:** Kept the `×` multiplier grouped with the buying cost input (`.cost-wrap`) so it never orphans at the end of row 1 on mobile.
- **Hidden Horizontal Scrollbars:** Hid thick native horizontal scrollbar tracks on `.tab-scroller` and `.cat-scroller` while preserving touch scrolling, and tightened mobile tab pill padding so all 3 tabs fit better at `390px`.
- **Dark-Mode Contrast:** Boosted `.btn-outline-primary`, `.btn-link`, and `.bi-wifi.text-success` contrast in `[data-bs-theme="dark"]`.
- **Report & Catalog Mobile Wrapping:** Kept `N টি গণনা` and category breakdown amounts single-line (`text-nowrap`), aligned low-stock badges consistently, added `data-label="অ্যাকশন"` to History mobile card action rows, made the Catalog search bar full-width on narrow screens, widened Catalog category `<select>` to `col-7` on mobile, and shortened the Notes placeholder to avoid truncation.

## [v2.1.3] - 2026-12-24
### Improved (Android Mobile UI/UX & Accessibility)
- **Touch Targets & Tap Response:** Added `touch-action: manipulation` on interactive controls and `@media (pointer: coarse)` hit-area sizing (40×40px quantity steppers, expanded `::after` hit areas on `.icon-action-btn`, taller header/category pill controls).
- **Safe Areas & Scroll Padding:** Added `scroll-padding-top` / `scroll-padding-bottom` on `html` so focused inputs stay clear of sticky/fixed bars, plus `env(safe-area-inset-*)` padding on `.topbar`, `.mobile-save-dock`, and `.app-toast`.
- **Dynamic Viewport & Scroll Performance:** Replaced `min-vh-100` with `min-height: 100dvh` on `.pin-gate`, added `content-visibility: auto` on `.item-count-row`, removed eager `autofocus` on `#pin-login`, and added `beforeunload` warning for unsaved catalog edits (`catalogDirty`).
- **Text Scaling & Polish:** Added `<meta name="text-scale" content="scale">`, `text-wrap: balance` on headings, `overflow-wrap: break-word` on `body`, `translate="no"` on shop name, tighter narrow-width `TopBar` spacing, and proper `…` ellipsis in loading/search text.

## [v2.1.2] - 2026-12-24
### Changed
- **Count Tab Cache Banner:** Replaced the `এখন সেভ করুন` button in the local-cache banner with **সব মুছুন** (Clear All inputs & local cache via `clearAllInputs()`), and removed the duplicate `সব মুছুন` button from the top action bar.

## [v2.1.1] - 2026-12-24
### Added & Improved
- **Shared Suite UI & Input Standards (`AGENTS.md`):**
  - Left-aligned all numeric inputs (`input[type="number"]`, `input[inputmode="decimal"]`, `input[inputmode="numeric"]:not(.pin-input)`), including `.qty-input` and `.cost-input`, while keeping `.pin-input` centered.
  - Added `isZeroValue()` helper in `src/utils/format.js` and `.input-zero` (`--input-zero-ink`) styling so numeric `0` values render in muted gray in both light and dark themes, on `:focus`, and when combined with `.input-dirty` or `.input-cached` (empty fields keep placeholder `"0"`).
  - Added per-field baseline comparison (`catalogBaseline`, `isCatalogFieldDirty`) and `.input-dirty` amber highlighting (aliased to `--cache-*`) across `CountTab`, `CatalogTab`, `QuickAddDialog`, and `SyncDialog`, including `#qa-cat` category selection in Quick Add.
  - Derived `catalogDirty` reactively from `categoriesDirty`, `deletedCatalogIds`, and per-field baseline diffs so reverting a modified catalog field automatically clears both `.input-dirty` and the `অসংরক্ষিত` badge.
- **Tests:** Added unit tests for `isZeroValue()` in `tests/inventory.test.js` and per-field/computed `catalogDirty` tracking in `tests/composables.test.js`.

## [v2.1.0] - 2026-12-24
### Fixed & Improved
- **Backend Data Safety & Performance (`code.js`):**
  - Replaced destructive `deleteRow()` calls in `saveCatalog_()` with in-memory `A:I` compaction so shop configuration and category columns (`K:L`, `N`) are never affected when deleting items.
  - Replaced `deleteRow()` in `deleteCount_()` with in-memory compaction and refreshed `Stock_Counts!C2:F` formulas to prevent `#REF!` errors.
  - Added chronological ascending sorting in `saveCount_()` so backdated stocktakes keep `Change_Amount` and `Dashboard` accurate.
  - Batched `Count_Details`, `Catalog`, and cost-sync writes to single `setValues()` calls per range for faster saves.
  - Added `safeText_()` spreadsheet formula-injection guard for free-text inputs and `CacheService` PIN failure throttling (5 attempts → 5-minute cooldown).
- **Frontend Reliability & Performance:**
  - Added `AbortController` cleanup for all global event listeners in `App.vue` on unmount.
  - Removed redundant deep watcher on `countDrafts` in `useCount.js` and persisted drafts directly on mutation.
  - Guaranteed chronological `changeAmount` calculation in `useReport.js` even if source rows are out of order.
  - Added unsaved indicator (`অসংরক্ষিত`) and empty-item-name validation in `CatalogTab.vue` / `useCatalog.js`.
- **Modern Web, PWA & Accessibility:**
  - Adopted ES2023 `.toSorted()` and `.toReversed()` across count and report modules.
  - Added `:aria-pressed` on filter/category toggle buttons, descriptive `:aria-label` on category progress bars and history delete buttons, and `>= 28px` touch targets on icon action buttons.
  - Added `<meta name="description">`, removed deprecated `apple-mobile-web-app-capable`, and upgraded `sw.js` to network-first static same-origin app-shell fallback caching (zero API/ledger data cached).
- **Tests:** Added `tests/composables.test.js` covering drafts, reload persistence, midnight lock rollover, catalog dirty/validation state, and report sorting; extended hygiene check to cover `CHANGELOG.md`.

## [v2.0.1] - 2026-12-21
### Refactored & Fixed
- **Unified Backend Transport:** Removed duplicate `fetchOrGasVerify()` in `useAuthSync.js` so login/unlock reuses `callBackend()` with proper JSON parse error handling.
- **Midnight Date Rollover:** Added reactive `today` ref updated on `visibilitychange` and `focus` so `isUnlocked` and `isTodayDate` update automatically if the app stays open past midnight.
- **Shared Helpers & Cleanup:** Added `isRemoteMode` computed, shared `closeDialog(key)` helper, `appendLocalCatalogItem()` helper, and removed unused `apiUrl` / `countDrafts` store exports.
- **Extracted Pure Inventory Logic:** Moved `applyDraftOverlay()` and `buildCountItemsPayload()` into `src/utils/inventory.js` with Vitest coverage.
- **UI & Accessibility Polish:** Fixed `TopBar.vue` sync spinner rendering, updated `ReportTab.vue` Chart.js instance in place (without full teardown/recreate), and added item-specific `aria-label`s to repeated `CatalogTab.vue` row inputs.

## [v2.0.0] - 2026-12-21
### Changed
- **Vue 3 SFC + Vite Rebuild (`pnpm`):** Rebuilt the entire front end into modular Vue 3 Single File Components (JavaScript, no TypeScript) bundled locally with Vite, Bootstrap 5, Bootstrap Icons, and a lazy-loaded Chart.js investment trend chart on the Report tab.
- **Local Build & Deploy (`gh-pages`):** Added `pnpm run deploy` (`vite build && gh-pages -d dist`) to deploy pre-built `dist/` assets directly to the `gh-pages` branch instead of building on GitHub.
- **Automated Testing:** Added Vitest + jsdom unit tests (`tests/inventory.test.js`) covering strict `dd/mm/yyyy` dates, formatting, inventory math, draft counting, low-stock detection, WhatsApp summary generation, and client hygiene.
- **Seamless Upgrade:** Preserved all existing `localStorage` keys (`ssi_api_url_v2`, `ssi_count_draft_v1`, `ssi_mobile_table_view`, `ssi_verified_pin`, `ssi_pin_expires_on`, `color-scheme`), live Google Sheet endpoint, amber cache highlighting, and `code.js` backend compatibility.

## [v1.0.4] - 2026-12-20
### Changed
- **Shop Name:** Updated shop name to **বিসমিল্লাহ টেলিকম** across the live Google Sheet (`Catalog!L2`, `Dashboard!A1`), page title, PWA manifest, sync modal footer, and app/backend fallbacks.

## [v1.0.3] - 2026-12-20
### Changed
- **Auth Cleanup:** Removed unused `ssi_pin_tier` storage key and cleaned up auth documentation.

## [v1.0.2] - 2026-12-20
### Fixed
- **Strict `dd/mm/yyyy` Date Display:** Hardened `fmtDate()` against timezone drift and updated the date picker to a semantic `<label>` with `showPicker()` so every date across the UI renders strictly as `dd/mm/yyyy`.
- **Google Sheet Formulas & Date Format:** Fixed PowerShell-stripped quotes in `Stock_Counts!C2:F200` and `Count_Details!I2:I2000` (eliminating `#ERROR!`) and applied `dd/mm/yyyy` number format to `Dashboard!B3`, `Stock_Counts!A2:A200`, and `Count_Details!B2:B2000`.

## [v1.0.1] - 2026-12-17
### Fixed
- **First-Visit PWA Install Pop-Up:** Updated `showInstallPopupOnce()`, `beforeinstallprompt`, and the 1200ms fallback trigger so the install modal opens reliably once on first visit and stays dismissed via `ssi_install_prompt_seen_v1`.

## [v1.0.0] - 2026-12-17
### Added
- Initial release backed by Google Sheets + Google Apps Script (`code.js`).
