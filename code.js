/**
 * Shohag Shop Inventory — Google Apps Script Backend
 * Connected to Google Sheet: 1-LYdGFslrC_EJ0E5l8C4Cle5EVczdcu8kqSpsk1_qWg
 */

const SPREADSHEET_ID = '1-LYdGFslrC_EJ0E5l8C4Cle5EVczdcu8kqSpsk1_qWg';
const TZ = 'Asia/Dhaka';

const SHEETS = {
  DASHBOARD: 'Dashboard',
  COUNTS: 'Stock_Counts',
  DETAILS: 'Count_Details',
  CATALOG: 'Catalog'
};

const VALID_PERIODS = { Weekly: true, Monthly: true, Special: true };
const MAX_PIN_FAILS = 5;
const PIN_LOCK_SECONDS = 300;
const PIN_FAIL_KEY = 'ssi_pin_fail_count';
const PIN_LOCK_KEY = 'ssi_pin_lock_until';

/**
 * Serves the HTML Web App if GAS-hosted. API actions require POST (never PIN in GET URLs).
 */
function doGet(e) {
  const params = (e && e.parameter) || {};
  if (params.action) {
    return jsonOut_({ ok: false, error: 'GET API requests are disabled. Use POST.' });
  }

  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('বিসমিল্লাহ টেলিকম — স্টক ও ইনভেন্টরি')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Handles JSON POST requests (expects Content-Type: text/plain to avoid CORS preflight).
 */
function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);
    const action = body.action || '';
    const payload = body.payload || {};
    const auth = checkPin_(body.pin || payload.pin || '');

    if (action === 'bootstrap') {
      return jsonOut_({ ok: true, auth: auth, data: getBootstrapData_() });
    }
    if (action === 'verifyPin') {
      return jsonOut_({ ok: true, verified: true, auth: auth });
    }

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) {
      return jsonOut_({ ok: false, error: 'Server busy. Please try again in a moment.' });
    }

    try {
      let data;
      if (action === 'saveCount') data = saveCount_(payload);
      else if (action === 'deleteCount') data = deleteCount_(payload);
      else if (action === 'quickAddItem') data = quickAddItem_(payload);
      else if (action === 'saveCatalog') data = saveCatalog_(payload);
      else throw new Error('Unknown action: ' + action);

      return jsonOut_({ ok: true, data: data });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonOut_({ ok: false, error: err.message || String(err) });
  }
}

/* ---------- Direct google.script.run wrappers ---------- */

function apiBootstrap(pin) {
  const auth = checkPin_(pin || '');
  return { ok: true, auth: auth, data: getBootstrapData_() };
}

function apiVerifyPin(pin) {
  const auth = checkPin_(pin || '');
  return { ok: true, verified: true, auth: auth };
}

function apiSaveCount(payload) {
  return withLock_(function () {
    checkPin_((payload && payload.pin) || '');
    return { ok: true, data: saveCount_(payload) };
  });
}

function apiDeleteCount(payload) {
  return withLock_(function () {
    checkPin_((payload && payload.pin) || '');
    return { ok: true, data: deleteCount_(payload) };
  });
}

function apiQuickAddItem(payload) {
  return withLock_(function () {
    checkPin_((payload && payload.pin) || '');
    return { ok: true, data: quickAddItem_(payload) };
  });
}

function apiSaveCatalog(payload) {
  return withLock_(function () {
    checkPin_((payload && payload.pin) || '');
    return { ok: true, data: saveCatalog_(payload) };
  });
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return { ok: false, error: 'Server busy. Please try again.' };
  }
  try {
    return fn();
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Core Data Reads & Mutations ---------- */

function getBootstrapData_() {
  const ss = getSS_();
  const catalogSheet = ss.getSheetByName(SHEETS.CATALOG);
  const detailsSheet = ss.getSheetByName(SHEETS.DETAILS);
  const countsSheet = ss.getSheetByName(SHEETS.COUNTS);

  // Catalog!A2:I
  const catLast = findLastDataRow_(catalogSheet, 1);
  const catalog = [];
  const catSet = {};
  const categories = [];

  if (catLast >= 2) {
    const rows = catalogSheet.getRange(2, 1, catLast - 1, 9).getValues();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0]) continue;
      const category = String(r[1] || '').trim() || 'General';
      catalog.push({
        itemId: String(r[0]).trim(),
        category: category,
        itemName: String(r[2] || '').trim(),
        unit: String(r[3] || 'pcs').trim() || 'pcs',
        unitCost: num_(r[4], 0),
        minQty: num_(r[5], 0),
        active: r[6] === true || String(r[6]).toUpperCase() === 'TRUE',
        sortOrder: num_(r[7], i + 1),
        note: String(r[8] || '')
      });
    }
  }
  catalog.sort(function (a, b) { return a.sortOrder - b.sortOrder; });

  // Managed categories in Catalog!N2:N, union with categories present on catalog items
  const catColLast = findLastDataRow_(catalogSheet, 14);
  if (catColLast >= 2) {
    const catRows = catalogSheet.getRange(2, 14, catColLast - 1, 1).getValues();
    for (let i = 0; i < catRows.length; i++) {
      const name = String(catRows[i][0] || '').trim();
      if (name && !catSet[name]) {
        catSet[name] = true;
        categories.push(name);
      }
    }
  }
  for (let i = 0; i < catalog.length; i++) {
    const c = catalog[i].category;
    if (c && !catSet[c]) {
      catSet[c] = true;
      categories.push(c);
    }
  }

  // Config in Catalog!K2:L (never leak raw App_PIN or Master_PIN in bootstrap payload)
  const config = { Shop_Name: 'বিসমিল্লাহ টেলিকম', Currency: '৳', Timezone: TZ };
  const cfgRows = catalogSheet.getRange(2, 11, 19, 2).getValues();
  for (let i = 0; i < cfgRows.length; i++) {
    const k = String(cfgRows[i][0] || '').trim();
    if (!k) continue;
    const lower = k.toLowerCase();
    if (lower === 'app_pin' || lower === 'master_pin') continue;
    config[k] = String(cfgRows[i][1] || '').trim();
  }
  const pins = getSheetPins_();
  config.pinRequired = Boolean(pins.appPin || pins.masterPin);

  // Count_Details!A2:I
  const detLast = findLastDataRow_(detailsSheet, 1);
  const details = [];
  if (detLast >= 2) {
    const rows = detailsSheet.getRange(2, 1, detLast - 1, 9).getValues();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0]) continue;
      details.push({
        entryId: String(r[0]).trim(),
        date: formatDate_(r[1]),
        category: String(r[2] || '').trim(),
        itemId: String(r[3] || '').trim(),
        itemName: String(r[4] || '').trim(),
        unit: String(r[5] || 'pcs').trim(),
        qty: num_(r[6], 0),
        unitCost: num_(r[7], 0),
        lineTotal: num_(r[8], 0)
      });
    }
  }

  // Stock_Counts!A2:I
  const cntLast = findLastDataRow_(countsSheet, 1);
  const counts = [];
  if (cntLast >= 2) {
    const rows = countsSheet.getRange(2, 1, cntLast - 1, 9).getValues();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0]) continue;
      counts.push({
        date: formatDate_(r[0]),
        periodType: String(r[1] || 'Weekly').trim(),
        itemsCounted: num_(r[2], 0),
        totalUnits: num_(r[3], 0),
        totalInvested: num_(r[4], 0),
        changeAmount: num_(r[5], 0),
        lowStockCount: num_(r[6], 0),
        notes: String(r[7] || ''),
        updatedAt: formatDateTime_(r[8])
      });
    }
  }
  counts.sort(function (a, b) { return b.date.localeCompare(a.date); });

  return {
    config: config,
    categories: categories,
    catalog: catalog,
    details: details,
    counts: counts,
    serverTime: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss')
  };
}

/**
 * Formula-safe save of periodic stocktake snapshot.
 * Never overwrites Count_Details!I or Stock_Counts!C:F.
 */
function saveCount_(payload) {
  const date = String(payload.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Valid date (YYYY-MM-DD) is required.');
  }
  const periodType = VALID_PERIODS[payload.periodType] ? String(payload.periodType) : 'Weekly';

  const ss = getSS_();
  const detailsSheet = ss.getSheetByName(SHEETS.DETAILS);
  const countsSheet = ss.getSheetByName(SHEETS.COUNTS);
  const catalogSheet = ss.getSheetByName(SHEETS.CATALOG);

  // 1. Index existing Count_Details rows (batch in memory, single write)
  const detLast = findLastDataRow_(detailsSheet, 1);
  const existing = detLast >= 2 ? detailsSheet.getRange(2, 1, detLast - 1, 8).getValues() : [];
  const idRowIdx = {};
  const existingDateItemIdx = {};
  for (let i = 0; i < existing.length; i++) {
    const entryId = String(existing[i][0] || '').trim();
    const rowDate = formatDate_(existing[i][1]);
    const rowItemId = String(existing[i][3] || '').trim();
    if (entryId) idRowIdx[entryId] = i;
    if (rowDate === date && rowItemId) {
      existingDateItemIdx[rowItemId] = i;
    }
  }

  const items = Array.isArray(payload.items) ? payload.items : [];
  const payloadItemMap = {};
  const newDetailRows = [];
  let existingChanged = false;

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const itemId = String(it.itemId || '').trim();
    if (!itemId) continue;

    const qty = Math.max(0, num_(it.qty, 0));
    const unitCost = Math.max(0, num_(it.unitCost, 0));
    payloadItemMap[itemId] = { qty: qty, unitCost: unitCost };

    const entryId = date + '_' + itemId;
    const rowValues = [
      entryId,
      date,
      safeText_(String(it.category || 'General').trim() || 'General'),
      itemId,
      safeText_(String(it.itemName || '').trim()),
      safeText_(String(it.unit || 'pcs').trim() || 'pcs'),
      qty,
      unitCost
    ];

    if (idRowIdx[entryId] !== undefined) {
      existing[idRowIdx[entryId]] = rowValues;
      existingChanged = true;
    } else if (qty > 0) {
      newDetailRows.push(rowValues);
    }
  }

  // Zero out any previously saved items on this date that were omitted in payload
  const existingIdsForDate = Object.keys(existingDateItemIdx);
  for (let i = 0; i < existingIdsForDate.length; i++) {
    const id = existingIdsForDate[i];
    if (!payloadItemMap[id]) {
      const idx = existingDateItemIdx[id];
      if (existing[idx][6] !== 0) {
        existing[idx][6] = 0;
        existingChanged = true;
      }
    }
  }

  if (existingChanged && existing.length > 0) {
    detailsSheet.getRange(2, 1, existing.length, 8).setValues(existing);
  }

  if (newDetailRows.length > 0) {
    const nextDetRow = Math.max(detLast + 1, 2);
    const neededRows = nextDetRow + newDetailRows.length - 1;
    if (neededRows > detailsSheet.getMaxRows()) {
      detailsSheet.insertRowsAfter(detailsSheet.getMaxRows(), neededRows - detailsSheet.getMaxRows() + 100);
    }
    detailsSheet.getRange(nextDetRow, 1, newDetailRows.length, 8).setValues(newDetailRows);
    // Ensure Line_Total formula exists if any appended row > 2000
    if (neededRows > 2000) {
      const startFormulaRow = Math.max(nextDetRow, 2001);
      const formulaCount = neededRows - startFormulaRow + 1;
      const formulas = [];
      for (let r = startFormulaRow; r <= neededRows; r++) {
        formulas.push(['=IF(A' + r + '="","",G' + r + '*H' + r + ')']);
      }
      detailsSheet.getRange(startFormulaRow, 9, formulaCount, 1).setFormulas(formulas);
    }
  }

  // 2. Optionally update Catalog default Unit_Cost if item cost was tweaked during count (single column write)
  if (payload.updateCatalogCosts) {
    const catLast = findLastDataRow_(catalogSheet, 1);
    if (catLast >= 2) {
      const catRows = catalogSheet.getRange(2, 1, catLast - 1, 5).getValues();
      const costCol = [];
      let costChanged = false;
      for (let i = 0; i < catRows.length; i++) {
        const id = String(catRows[i][0] || '').trim();
        const oldCost = num_(catRows[i][4], 0);
        if (id && payloadItemMap[id] && payloadItemMap[id].unitCost !== oldCost) {
          costCol.push([payloadItemMap[id].unitCost]);
          costChanged = true;
        } else {
          costCol.push([catRows[i][4]]);
        }
      }
      if (costChanged) {
        catalogSheet.getRange(2, 5, catLast - 1, 1).setValues(costCol);
      }
    }
  }

  // 3. Upsert Stock_Counts!A,B,G,H,I sorted chronologically ascending by Date (leaving formula columns C:F intact)
  const nowStr = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
  const cntLast = findLastDataRow_(countsSheet, 1);
  const entries = [];
  let foundDate = false;
  if (cntLast >= 2) {
    const existingCounts = countsSheet.getRange(2, 1, cntLast - 1, 9).getValues();
    for (let i = 0; i < existingCounts.length; i++) {
      const r = existingCounts[i];
      const rowDate = formatDate_(r[0]);
      if (!rowDate) continue;
      if (rowDate === date) {
        entries.push({
          date: date,
          periodType: periodType,
          lowStockCount: Math.max(0, num_(payload.lowStockCount, 0)),
          notes: safeText_(payload.notes || ''),
          updatedAt: nowStr
        });
        foundDate = true;
      } else {
        entries.push({
          date: rowDate,
          periodType: String(r[1] || 'Weekly').trim(),
          lowStockCount: Math.max(0, num_(r[6], 0)),
          notes: safeText_(r[7] || ''),
          updatedAt: formatDateTime_(r[8])
        });
      }
    }
  }
  if (!foundDate) {
    entries.push({
      date: date,
      periodType: periodType,
      lowStockCount: Math.max(0, num_(payload.lowStockCount, 0)),
      notes: safeText_(payload.notes || ''),
      updatedAt: nowStr
    });
  }
  entries.sort(function (a, b) { return a.date.localeCompare(b.date); });

  const neededCountRows = entries.length + 1;
  if (neededCountRows > countsSheet.getMaxRows()) {
    countsSheet.insertRowsAfter(countsSheet.getMaxRows(), neededCountRows - countsSheet.getMaxRows() + 50);
  }
  if (entries.length > 0) {
    const abRows = entries.map(function (en) { return [en.date, en.periodType]; });
    const ghiRows = entries.map(function (en) { return [en.lowStockCount, en.notes, en.updatedAt]; });
    countsSheet.getRange(2, 1, entries.length, 2).setValues(abRows);
    countsSheet.getRange(2, 7, entries.length, 3).setValues(ghiRows);
  }
  if (neededCountRows > 200) {
    ensureStockCountFormulas_(countsSheet, neededCountRows);
  }

  SpreadsheetApp.flush();
  return getBootstrapData_();
}

function deleteCount_(payload) {
  const date = String(payload.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Valid date (YYYY-MM-DD) is required.');
  }

  const ss = getSS_();
  const countsSheet = ss.getSheetByName(SHEETS.COUNTS);
  const detailsSheet = ss.getSheetByName(SHEETS.DETAILS);

  // Compact Stock_Counts without deleteRow() and refresh C:F formulas to prevent #REF!
  const cntLast = findLastDataRow_(countsSheet, 1);
  if (cntLast >= 2) {
    const rows = countsSheet.getRange(2, 1, cntLast - 1, 9).getValues();
    const surviving = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const rowDate = formatDate_(r[0]);
      if (!rowDate || rowDate === date) continue;
      surviving.push({
        date: rowDate,
        periodType: String(r[1] || 'Weekly').trim(),
        lowStockCount: Math.max(0, num_(r[6], 0)),
        notes: safeText_(r[7] || ''),
        updatedAt: formatDateTime_(r[8])
      });
    }
    surviving.sort(function (a, b) { return a.date.localeCompare(b.date); });
    if (surviving.length > 0) {
      countsSheet.getRange(2, 1, surviving.length, 2).setValues(
        surviving.map(function (en) { return [en.date, en.periodType]; })
      );
      countsSheet.getRange(2, 7, surviving.length, 3).setValues(
        surviving.map(function (en) { return [en.lowStockCount, en.notes, en.updatedAt]; })
      );
    }
    const clearStart = surviving.length + 2;
    if (cntLast >= clearStart) {
      countsSheet.getRange(clearStart, 1, cntLast - clearStart + 1, 2).clearContent();
      countsSheet.getRange(clearStart, 7, cntLast - clearStart + 1, 3).clearContent();
    }
    ensureStockCountFormulas_(countsSheet, Math.max(200, cntLast));
  }

  // Compact Count_Details A:H without deleteRow() so I2:I2000 formulas remain intact
  const detLast = findLastDataRow_(detailsSheet, 1);
  if (detLast >= 2) {
    const detRows = detailsSheet.getRange(2, 1, detLast - 1, 8).getValues();
    const survivingDet = [];
    for (let i = 0; i < detRows.length; i++) {
      const r = detRows[i];
      if (!r[0]) continue;
      if (formatDate_(r[1]) === date) continue;
      survivingDet.push([
        r[0],
        formatDate_(r[1]) || r[1],
        safeText_(r[2]),
        r[3],
        safeText_(r[4]),
        safeText_(r[5]),
        r[6],
        r[7]
      ]);
    }
    if (survivingDet.length > 0) {
      detailsSheet.getRange(2, 1, survivingDet.length, 8).setValues(survivingDet);
    }
    const detClearStart = survivingDet.length + 2;
    if (detLast >= detClearStart) {
      detailsSheet.getRange(detClearStart, 1, detLast - detClearStart + 1, 8).clearContent();
    }
  }

  SpreadsheetApp.flush();
  return getBootstrapData_();
}

function quickAddItem_(payload) {
  const itemName = String(payload.itemName || '').trim();
  const category = String(payload.category || '').trim() || 'General';
  if (!itemName) throw new Error('Item name is required.');

  const ss = getSS_();
  const catalogSheet = ss.getSheetByName(SHEETS.CATALOG);
  const lastRow = findLastDataRow_(catalogSheet, 1);

  let maxNum = 0;
  let maxSort = 0;
  if (lastRow >= 2) {
    const existing = catalogSheet.getRange(2, 1, lastRow - 1, 8).getValues();
    for (let i = 0; i < existing.length; i++) {
      const m = String(existing[i][0] || '').match(/ITM-(\d+)/i);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
      maxSort = Math.max(maxSort, num_(existing[i][7], 0));
    }
  }

  const itemId = String(payload.itemId || '').trim() || ('ITM-' + String(maxNum + 1).padStart(3, '0'));
  const targetRow = Math.max(lastRow + 1, 2);

  catalogSheet.getRange(targetRow, 1, 1, 9).setValues([[
    itemId,
    safeText_(category),
    safeText_(itemName),
    safeText_(String(payload.unit || 'pcs').trim() || 'pcs'),
    Math.max(0, num_(payload.unitCost, 0)),
    Math.max(0, num_(payload.minQty, 0)),
    payload.active !== false,
    maxSort + 1,
    safeText_(String(payload.note || ''))
  ]]);

  ensureCategoryExists_(catalogSheet, category);

  SpreadsheetApp.flush();
  return getBootstrapData_();
}

function saveCatalog_(payload) {
  const items = Array.isArray(payload.items) ? payload.items : [];
  const deletedIds = Array.isArray(payload.deletedIds) ? payload.deletedIds : [];
  const hasCategories = Array.isArray(payload.categories);
  const hasNewPin = payload.appPin !== undefined && String(payload.appPin).trim() !== '';

  if (items.length === 0 && deletedIds.length === 0 && !hasCategories && !hasNewPin) {
    throw new Error('No catalog changes provided.');
  }

  const ss = getSS_();
  const sheet = ss.getSheetByName(SHEETS.CATALOG);

  if (hasNewPin) {
    const pinStr = String(payload.appPin).trim();
    const cfgRows = sheet.getRange(2, 11, 19, 2).getValues();
    let pinRow = 0;
    let nextCfgRow = 2;
    for (let i = 0; i < cfgRows.length; i++) {
      const k = String(cfgRows[i][0] || '').trim();
      if (k) nextCfgRow = i + 3;
      if (k.toLowerCase() === 'app_pin') {
        pinRow = i + 2;
        break;
      }
    }
    const targetCfgRow = pinRow || nextCfgRow;
    sheet.getRange(targetCfgRow, 11, 1, 2).setNumberFormats([['@', '@']]);
    sheet.getRange(targetCfgRow, 11, 1, 2).setValues([['App_PIN', pinStr]]);
  }

  // Compact Catalog!A2:I in memory — NEVER call sheet.deleteRow() because K:L and N share rows
  if (items.length > 0 || deletedIds.length > 0) {
    const delSet = {};
    for (let i = 0; i < deletedIds.length; i++) {
      const id = String(deletedIds[i] || '').trim();
      if (id) delSet[id] = true;
    }

    const oldLastRow = findLastDataRow_(sheet, 1);
    const existingRows = oldLastRow >= 2 ? sheet.getRange(2, 1, oldLastRow - 1, 9).getValues() : [];
    const compactedRows = [];
    const idIndexMap = {};
    let maxNum = 0;
    let maxSort = 0;

    for (let i = 0; i < existingRows.length; i++) {
      const r = existingRows[i];
      const id = String(r[0] || '').trim();
      if (!id || delSet[id]) continue;
      const m = id.match(/ITM-(\d+)/i);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
      maxSort = Math.max(maxSort, num_(r[7], 0));
      idIndexMap[id] = compactedRows.length;
      compactedRows.push([
        id,
        safeText_(r[1]),
        safeText_(r[2]),
        safeText_(r[3]),
        num_(r[4], 0),
        num_(r[5], 0),
        r[6] === true || String(r[6]).toUpperCase() === 'TRUE',
        num_(r[7], compactedRows.length + 1),
        safeText_(r[8])
      ]);
    }

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      let itemId = String(it.itemId || '').trim();
      if (!itemId) {
        maxNum += 1;
        itemId = 'ITM-' + String(maxNum).padStart(3, '0');
      }
      const category = safeText_(String(it.category || 'General').trim() || 'General');
      const itemName = safeText_(String(it.itemName || itemId).trim());
      const unit = safeText_(String(it.unit || 'pcs').trim() || 'pcs');
      const unitCost = Math.max(0, num_(it.unitCost, 0));
      const minQty = Math.max(0, num_(it.minQty, 0));
      const active = Boolean(it.active);
      const note = safeText_(String(it.note || ''));

      if (idIndexMap[itemId] !== undefined) {
        const idx = idIndexMap[itemId];
        compactedRows[idx] = [itemId, category, itemName, unit, unitCost, minQty, active, num_(it.sortOrder, idx + 1), note];
      } else {
        maxSort += 1;
        idIndexMap[itemId] = compactedRows.length;
        compactedRows.push([itemId, category, itemName, unit, unitCost, minQty, active, num_(it.sortOrder, maxSort), note]);
      }
    }

    const neededRows = compactedRows.length + 1;
    if (neededRows > sheet.getMaxRows()) {
      sheet.insertRowsAfter(sheet.getMaxRows(), neededRows - sheet.getMaxRows() + 50);
    }
    if (compactedRows.length > 0) {
      sheet.getRange(2, 1, compactedRows.length, 9).setValues(compactedRows);
    }
    if (oldLastRow > neededRows) {
      sheet.getRange(neededRows + 1, 1, oldLastRow - neededRows, 9).clearContent();
    }
  }

  // Sync Categories column N2:N
  if (hasCategories || items.length > 0) {
    const seen = {};
    const finalCats = [];
    const provided = hasCategories ? payload.categories : [];
    for (let i = 0; i < provided.length; i++) {
      const c = String(provided[i] || '').trim();
      if (c && !seen[c]) {
        seen[c] = true;
        finalCats.push([safeText_(c)]);
      }
    }
    for (let i = 0; i < items.length; i++) {
      const c = String(items[i].category || '').trim();
      if (c && !seen[c]) {
        seen[c] = true;
        finalCats.push([safeText_(c)]);
      }
    }
    const oldCatLast = findLastDataRow_(sheet, 14);
    if (oldCatLast >= 2) {
      sheet.getRange(2, 14, oldCatLast - 1, 1).clearContent();
    }
    if (finalCats.length > 0) {
      sheet.getRange(2, 14, finalCats.length, 1).setValues(finalCats);
    }
  }

  SpreadsheetApp.flush();
  return getBootstrapData_();
}

/* ---------- Helpers ---------- */

function safeText_(val) {
  const s = val == null ? '' : String(val);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function ensureStockCountFormulas_(countsSheet, upToRow) {
  const endRow = Math.max(2, upToRow);
  if (endRow > countsSheet.getMaxRows()) {
    countsSheet.insertRowsAfter(countsSheet.getMaxRows(), endRow - countsSheet.getMaxRows() + 50);
  }
  const formulas = [];
  for (let r = 2; r <= endRow; r++) {
    formulas.push([
      '=IF(A' + r + '="","",COUNTIFS(Count_Details!$B$2:$B,A' + r + ',Count_Details!$G$2:$G,">0"))',
      '=IF(A' + r + '="","",SUMIFS(Count_Details!$G$2:$G,Count_Details!$B$2:$B,A' + r + '))',
      '=IF(A' + r + '="","",SUMIFS(Count_Details!$I$2:$I,Count_Details!$B$2:$B,A' + r + '))',
      '=IF(A' + r + '="","",IF(ROW()=2,0,E' + r + '-E' + (r - 1) + '))'
    ]);
  }
  countsSheet.getRange(2, 3, formulas.length, 4).setFormulas(formulas);
}

function ensureCategoryExists_(catalogSheet, category) {
  const catName = String(category || '').trim();
  if (!catName) return;
  const catColLast = findLastDataRow_(catalogSheet, 14);
  if (catColLast >= 2) {
    const existing = catalogSheet.getRange(2, 14, catColLast - 1, 1).getValues();
    for (let i = 0; i < existing.length; i++) {
      if (String(existing[i][0] || '').trim() === catName) return;
    }
  }
  catalogSheet.getRange(Math.max(catColLast + 1, 2), 14).setValue(safeText_(catName));
}

function getSS_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function findLastDataRow_(sheet, colIndex) {
  const maxRows = sheet.getMaxRows();
  const vals = sheet.getRange(1, colIndex, maxRows, 1).getValues();
  for (let i = vals.length - 1; i >= 0; i--) {
    if (vals[i][0] !== '' && vals[i][0] !== null) {
      return i + 1;
    }
  }
  return 1;
}

function formatDate_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val)) {
    return Utilities.formatDate(val, TZ, 'yyyy-MM-dd');
  }
  const s = String(val).trim();
  const m = s.match(/^\d{4}-\d{2}-\d{2}/);
  return m ? m[0] : s;
}

function formatDateTime_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val)) {
    return Utilities.formatDate(val, TZ, 'yyyy-MM-dd HH:mm:ss');
  }
  return String(val).trim();
}

function num_(val, fallback) {
  const n = Number(val);
  return isNaN(n) ? fallback : n;
}

function getSheetPins_() {
  let appPin = '';
  let masterPin = '';
  try {
    const sheet = getSS_().getSheetByName(SHEETS.CATALOG);
    if (sheet) {
      const cfgRows = sheet.getRange(2, 11, 19, 2).getValues();
      for (let i = 0; i < cfgRows.length; i++) {
        const key = String(cfgRows[i][0] || '').trim().toLowerCase();
        const val = String(cfgRows[i][1] || '').trim();
        if (!val) continue;
        if (key === 'app_pin' && !appPin) appPin = val;
        if (key === 'master_pin' && !masterPin) masterPin = val;
      }
    }
  } catch (e) {
    // Fall back to ScriptProperties below if Catalog tab lookup fails
  }
  const props = PropertiesService.getScriptProperties();
  if (!appPin) appPin = String(props.getProperty('APP_PIN') || '').trim();
  if (!masterPin) masterPin = String(props.getProperty('MASTER_PIN') || '').trim();
  return { appPin: appPin, masterPin: masterPin };
}

function checkPin_(providedPin) {
  let cache = null;
  try {
    cache = CacheService.getScriptCache();
    const lockUntil = Number(cache.get(PIN_LOCK_KEY) || 0);
    if (lockUntil && Date.now() < lockUntil) {
      throw new Error('অনেকবার ভুল পিন দেওয়া হয়েছে। ৫ মিনিট পর আবার চেষ্টা করুন।');
    }
  } catch (err) {
    if (err && err.message && err.message.indexOf('অনেকবার ভুল পিন') !== -1) throw err;
    cache = null;
  }

  const pins = getSheetPins_();
  const pinStr = String(providedPin || '').trim();
  const clearPinFails = function () {
    if (!cache) return;
    try {
      cache.removeAll([PIN_FAIL_KEY, PIN_LOCK_KEY]);
    } catch (e) {}
  };

  if (!pins.appPin && !pins.masterPin) {
    clearPinFails();
    return { pinType: 'none', unlockDays: 1 };
  }
  if (pins.masterPin && pinStr === pins.masterPin) {
    clearPinFails();
    return { pinType: 'master', unlockDays: 30 };
  }
  if (pins.appPin && pinStr === pins.appPin) {
    clearPinFails();
    return { pinType: 'daily', unlockDays: 1 };
  }

  if (cache) {
    try {
      const fails = Number(cache.get(PIN_FAIL_KEY) || 0) + 1;
      if (fails >= MAX_PIN_FAILS) {
        cache.put(PIN_LOCK_KEY, String(Date.now() + PIN_LOCK_SECONDS * 1000), PIN_LOCK_SECONDS);
        cache.remove(PIN_FAIL_KEY);
      } else {
        cache.put(PIN_FAIL_KEY, String(fails), PIN_LOCK_SECONDS);
      }
    } catch (e) {}
  }

  throw new Error('Invalid PIN. Please enter the correct PIN.');
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
