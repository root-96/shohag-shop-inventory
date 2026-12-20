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

  // 1. Index existing Count_Details rows
  const detLast = findLastDataRow_(detailsSheet, 1);
  const idRowMap = {};
  const existingDateItemRows = {};
  if (detLast >= 2) {
    const existing = detailsSheet.getRange(2, 1, detLast - 1, 4).getValues();
    for (let i = 0; i < existing.length; i++) {
      const entryId = String(existing[i][0] || '').trim();
      const rowDate = formatDate_(existing[i][1]);
      const rowItemId = String(existing[i][3] || '').trim();
      if (entryId) idRowMap[entryId] = i + 2;
      if (rowDate === date && rowItemId) {
        existingDateItemRows[rowItemId] = i + 2;
      }
    }
  }

  const items = Array.isArray(payload.items) ? payload.items : [];
  const payloadItemMap = {};
  const newDetailRows = [];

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
      String(it.category || 'General').trim(),
      itemId,
      String(it.itemName || '').trim(),
      String(it.unit || 'pcs').trim(),
      qty,
      unitCost
    ];

    if (idRowMap[entryId]) {
      detailsSheet.getRange(idRowMap[entryId], 1, 1, 8).setValues([rowValues]);
    } else if (qty > 0) {
      newDetailRows.push(rowValues);
    }
  }

  // Zero out any previously saved items on this date that were omitted in payload
  const existingIdsForDate = Object.keys(existingDateItemRows);
  for (let i = 0; i < existingIdsForDate.length; i++) {
    const id = existingIdsForDate[i];
    if (!payloadItemMap[id]) {
      detailsSheet.getRange(existingDateItemRows[id], 7).setValue(0);
    }
  }

  if (newDetailRows.length > 0) {
    const nextDetRow = Math.max(detLast + 1, 2);
    const neededRows = nextDetRow + newDetailRows.length - 1;
    if (neededRows > detailsSheet.getMaxRows()) {
      detailsSheet.insertRowsAfter(detailsSheet.getMaxRows(), neededRows - detailsSheet.getMaxRows() + 100);
    }
    detailsSheet.getRange(nextDetRow, 1, newDetailRows.length, 8).setValues(newDetailRows);
    // Ensure Line_Total formula exists if row > 2000
    for (let i = 0; i < newDetailRows.length; i++) {
      const r = nextDetRow + i;
      if (r > 2000) {
        detailsSheet.getRange(r, 9).setFormula('=IF(A' + r + '="","",G' + r + '*H' + r + ')');
      }
    }
  }

  // 2. Optionally update Catalog default Unit_Cost if item cost was tweaked during count
  if (payload.updateCatalogCosts) {
    const catLast = findLastDataRow_(catalogSheet, 1);
    if (catLast >= 2) {
      const catRows = catalogSheet.getRange(2, 1, catLast - 1, 5).getValues();
      for (let i = 0; i < catRows.length; i++) {
        const id = String(catRows[i][0] || '').trim();
        if (id && payloadItemMap[id]) {
          const oldCost = num_(catRows[i][4], 0);
          const newCost = payloadItemMap[id].unitCost;
          if (newCost !== oldCost) {
            catalogSheet.getRange(i + 2, 5).setValue(newCost);
          }
        }
      }
    }
  }

  // 3. Upsert Stock_Counts!A,B,G,H,I (leaving formula columns C:F untouched)
  const cntLast = findLastDataRow_(countsSheet, 1);
  let targetRow = 0;
  if (cntLast >= 2) {
    const existingDates = countsSheet.getRange(2, 1, cntLast - 1, 1).getValues();
    for (let i = 0; i < existingDates.length; i++) {
      if (formatDate_(existingDates[i][0]) === date) {
        targetRow = i + 2;
        break;
      }
    }
  }
  if (!targetRow) {
    targetRow = Math.max(cntLast + 1, 2);
    if (targetRow > countsSheet.getMaxRows()) {
      countsSheet.insertRowsAfter(countsSheet.getMaxRows(), 50);
    }
    countsSheet.getRange(targetRow, 1).setValue(date);
    if (targetRow > 200) {
      countsSheet.getRange(targetRow, 3, 1, 4).setFormulas([[
        '=IF(A' + targetRow + '="","",COUNTIFS(Count_Details!$B$2:$B,A' + targetRow + ',Count_Details!$G$2:$G,">0"))',
        '=IF(A' + targetRow + '="","",SUMIFS(Count_Details!$G$2:$G,Count_Details!$B$2:$B,A' + targetRow + '))',
        '=IF(A' + targetRow + '="","",SUMIFS(Count_Details!$I$2:$I,Count_Details!$B$2:$B,A' + targetRow + '))',
        '=IF(A' + targetRow + '="","",IF(ROW()=2,0,E' + targetRow + '-E' + (targetRow - 1) + '))'
      ]]);
    }
  }

  const nowStr = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
  countsSheet.getRange(targetRow, 2).setValue(periodType);
  countsSheet.getRange(targetRow, 7, 1, 3).setValues([[
    Math.max(0, num_(payload.lowStockCount, 0)),
    String(payload.notes || ''),
    nowStr
  ]]);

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

  // Delete matching Stock_Counts row(s) bottom-to-top
  const cntLast = findLastDataRow_(countsSheet, 1);
  if (cntLast >= 2) {
    const dates = countsSheet.getRange(2, 1, cntLast - 1, 1).getValues();
    for (let i = dates.length - 1; i >= 0; i--) {
      if (formatDate_(dates[i][0]) === date) {
        countsSheet.deleteRow(i + 2);
      }
    }
  }

  // Delete matching Count_Details rows bottom-to-top
  const detLast = findLastDataRow_(detailsSheet, 1);
  if (detLast >= 2) {
    const detDates = detailsSheet.getRange(2, 2, detLast - 1, 1).getValues();
    for (let i = detDates.length - 1; i >= 0; i--) {
      if (formatDate_(detDates[i][0]) === date) {
        detailsSheet.deleteRow(i + 2);
      }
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
    category,
    itemName,
    String(payload.unit || 'pcs').trim() || 'pcs',
    Math.max(0, num_(payload.unitCost, 0)),
    Math.max(0, num_(payload.minQty, 0)),
    payload.active !== false,
    maxSort + 1,
    String(payload.note || '')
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

  // Delete removed items bottom-to-top
  if (deletedIds.length > 0) {
    const delSet = {};
    for (let i = 0; i < deletedIds.length; i++) {
      const id = String(deletedIds[i] || '').trim();
      if (id) delSet[id] = true;
    }
    const lastBeforeDel = findLastDataRow_(sheet, 1);
    if (lastBeforeDel >= 2) {
      const ids = sheet.getRange(2, 1, lastBeforeDel - 1, 1).getValues();
      for (let i = ids.length - 1; i >= 0; i--) {
        const id = String(ids[i][0] || '').trim();
        if (id && delSet[id]) {
          sheet.deleteRow(i + 2);
        }
      }
    }
  }

  // Upsert items
  if (items.length > 0) {
    const lastRow = findLastDataRow_(sheet, 1);
    const idRowMap = {};
    let maxSort = 0;
    let maxNum = 0;
    if (lastRow >= 2) {
      const existing = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
      for (let i = 0; i < existing.length; i++) {
        const id = String(existing[i][0] || '').trim();
        if (id) idRowMap[id] = i + 2;
        const m = id.match(/ITM-(\d+)/i);
        if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
        maxSort = Math.max(maxSort, num_(existing[i][7], 0));
      }
    }

    const newRows = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      let itemId = String(it.itemId || '').trim();
      if (!itemId) {
        maxNum += 1;
        itemId = 'ITM-' + String(maxNum).padStart(3, '0');
      }
      const category = String(it.category || 'General').trim() || 'General';
      const itemName = String(it.itemName || itemId).trim();
      const unit = String(it.unit || 'pcs').trim() || 'pcs';
      const unitCost = Math.max(0, num_(it.unitCost, 0));
      const minQty = Math.max(0, num_(it.minQty, 0));
      const active = Boolean(it.active);
      const sortOrder = num_(it.sortOrder, i + 1);
      const note = String(it.note || '');

      if (idRowMap[itemId]) {
        const row = idRowMap[itemId];
        sheet.getRange(row, 2, 1, 8).setValues([[category, itemName, unit, unitCost, minQty, active, sortOrder, note]]);
      } else {
        maxSort += 1;
        newRows.push([itemId, category, itemName, unit, unitCost, minQty, active, num_(it.sortOrder, maxSort), note]);
      }
    }

    if (newRows.length > 0) {
      const insertRow = Math.max(lastRow + 1, 2);
      sheet.getRange(insertRow, 1, newRows.length, 9).setValues(newRows);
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
        finalCats.push([c]);
      }
    }
    for (let i = 0; i < items.length; i++) {
      const c = String(items[i].category || '').trim();
      if (c && !seen[c]) {
        seen[c] = true;
        finalCats.push([c]);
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
  catalogSheet.getRange(Math.max(catColLast + 1, 2), 14).setValue(catName);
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
  const pins = getSheetPins_();
  const pinStr = String(providedPin || '').trim();
  if (!pins.appPin && !pins.masterPin) {
    return { pinType: 'none', unlockDays: 1 };
  }
  if (pins.masterPin && pinStr === pins.masterPin) {
    return { pinType: 'master', unlockDays: 30 };
  }
  if (pins.appPin && pinStr === pins.appPin) {
    return { pinType: 'daily', unlockDays: 1 };
  }
  throw new Error('Invalid PIN. Please enter the correct PIN.');
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
