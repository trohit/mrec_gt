/**
 * MNIT 2002 reunion: public stats endpoint.
 * Paste in Apps Script of the form's RESPONSE SHEET (Extensions > Apps Script).
 * Deploy > New deployment > Web app > Execute as: Me > Access: Anyone.
 *
 * Returns ONLY: totals, per-branch counts, and "First L." for people who opted in.
 * Phone, email, screenshots, other columns never leave the sheet.
 *
 * Column detection is by header text. If wrong, set exact header text in COL below.
 */
var SHEET_NAME = '';          // '' = first sheet
var COL = { name: '', branch: '', heads: '', optin: '' }; // exact header overrides, optional
var CACHE_SECONDS = 300;

function doGet() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('stats');
  if (hit) return out_(hit);
  var json = JSON.stringify(build_());
  cache.put('stats', json, CACHE_SECONDS);
  return out_(json);
}

function out_(s) {
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}

function build_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = SHEET_NAME ? ss.getSheetByName(SHEET_NAME) : ss.getSheets()[0];
  var v = sh.getDataRange().getValues();
  var H = v[0].map(function (h) { return String(h).trim(); });
  var L = H.map(function (h) { return h.toLowerCase(); });

  function byExact(t) { return t ? H.indexOf(t) : -1; }
  function find(re, not) {
    for (var i = 0; i < L.length; i++) if (re.test(L[i]) && !(not && not.test(L[i]))) return i;
    return -1;
  }
  var iOpt = byExact(COL.optin);
  if (iOpt < 0) iOpt = find(/(show|display|public|list).*name|name.*(public|show|display|list)/);
  var iBranch = byExact(COL.branch);
  if (iBranch < 0) iBranch = find(/branch|department|stream/);
  var iName = byExact(COL.name);
  if (iName < 0) iName = find(/name/, /show|display|public|list|nick|spouse|partner|family|kid|child|guest/);
  var iHeads = byExact(COL.heads);
  if (iHeads < 0) iHeads = find(/head ?count|how many|total (people|persons|members)|family (size|members)|no\.? of (people|persons|attendees|members)/);

  var res = { updated: new Date().toISOString(), total: 0, heads: 0, branches: {} };

  for (var r = 1; r < v.length; r++) {
    var row = v[r];
    var b = iBranch >= 0 ? branch_(row[iBranch]) : 'Other';
    var o = res.branches[b] || (res.branches[b] = { count: 0, heads: 0, names: [] });
    var n = iHeads >= 0 ? parseInt(String(row[iHeads]).match(/\d+/) || '1', 10) : 1;
    if (!(n >= 1 && n <= 20)) n = 1;
    o.count++; o.heads += n; res.total++; res.heads += n;

    var opt = iOpt >= 0 ? String(row[iOpt]).trim() : '';
    if (opt && !/^(no|false|n)\b/i.test(opt) && iName >= 0) {
      var nm = short_(row[iName]);
      if (nm) o.names.push(nm);
    }
  }
  return res;
}

function branch_(s) {
  s = String(s).toLowerCase();
  if (/comput|\bcse?\b/.test(s)) return 'CS';
  if (/electronic|\bece\b|communic/.test(s)) return 'ECE';
  if (/mech/.test(s)) return 'Mechanical';
  if (/electrical|\bee\b/.test(s)) return 'Electrical';
  if (/chem/.test(s)) return 'Chemical';
  if (/metal/.test(s)) return 'Metallurgy';
  if (/civil/.test(s)) return 'Civil';
  if (/arch/.test(s)) return 'Architecture';
  return 'Other';
}

// "rahul kumar sharma" -> "Rahul S."
function short_(full) {
  var p = String(full).trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '';
  var cap = function (w) { w = w.replace(/[^A-Za-z\u00C0-\u024F\u0900-\u097F'-]/g, ''); return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); };
  var first = cap(p[0]);
  if (!first) return '';
  if (p.length === 1) return first;
  var last = cap(p[p.length - 1]);
  return last ? first + ' ' + last.charAt(0).toUpperCase() + '.' : first;
}
