# Changelog

All notable changes to **Shohag Shop Inventory** will be documented in this file.

## [v1.0.4] - 2026-12-20
### Changed
- **Shop Name:** Updated shop name to **বিসমিল্লাহ টেলিকম** across the live Google Sheet (`Catalog!L2`, `Dashboard!A1`), page title, PWA manifest, sync modal footer, and app/backend fallbacks.

## [v1.0.3] - 2026-12-20
### Changed
- **Auth Cleanup:** Removed unused `ssi_pin_tier` storage key and cleaned up auth documentation.

## [v1.0.2] - 2026-12-20
### Fixed
- **Strict `dd/mm/yyyy` Date Display:** Hardened `fmtDate()` against timezone drift and updated the date picker to a semantic `<label>` with `showPicker()` so every date across the UI (Count picker, Report KPIs, Category Breakdown selector, History table/cards, WhatsApp copy, confirm dialogs, and Sync modal footer) renders strictly as `dd/mm/yyyy`.
- **Google Sheet Formulas & Date Format:** Fixed PowerShell-stripped quotes in `Stock_Counts!C2:F200` and `Count_Details!I2:I2000` (eliminating `#ERROR!`) and applied `dd/mm/yyyy` number format to `Dashboard!B3`, `Stock_Counts!A2:A200`, and `Count_Details!B2:B2000`.

## [v1.0.1] - 2026-12-17
### Fixed
- **First-Visit PWA Install Pop-Up:** Updated `showInstallPopupOnce()`, `beforeinstallprompt`, and the 1200ms fallback trigger so the install modal opens reliably once on a user's very first visit (even before PIN unlock or on iOS/browsers without `beforeinstallprompt`) and stays dismissed via `ssi_install_prompt_seen_v1`.

## [v1.0.0] - 2026-12-17
### Added
- **Google Sheet & Apps Script Backend (`code.js`):** 4-tab spreadsheet (`Dashboard`, `Stock_Counts`, `Count_Details`, `Catalog`) with formula-safe upserts, snapshot cost locking, optional catalog cost sync, `quickAddItem`, `saveCatalog`, `deleteCount`, and POST-only PIN authentication.
- **Periodic Stocktake UI (`index.html`, `styles.css`, `app.js`):**
  - Deep Slate Indigo & Cobalt theme with Light / Dark / System mode (`color-scheme`) and `Noto Sans Bengali` + `Plus Jakarta Sans`.
  - **Local Input Sync & Amber Cache Highlight:** Auto-persists unsaved inputs per date (`ssi_count_draft_v1`), highlights cached input boxes in amber, displays a cached-edit banner & badge, and includes a confirmed **Clear All** reset button.
  - Category filter pills, item search, `−`/`+` steppers, **Copy Previous Count**, **Quick + Add Item** modal (with inline new category support), and optional `Min_Qty` low-stock badges.
  - **Report Tab:** KPI cards, per-date Category Investment Breakdown bars, Low-Stock alert panel, Weekly/Monthly/Special history filter, WhatsApp report copy, and remembered mobile **Cards / Table** toggle.
  - **Catalog & Settings Tab:** Blank live Google Sheet ready for real items (rich sample dataset in `localhost` Demo Mode only), Category Manager, inline item editor, 3-state theme selector, and Daily PIN updater.
- **PWA Assets:** Custom Deep Indigo inventory box `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png`, `manifest.webmanifest`, and network-only `sw.js`.
