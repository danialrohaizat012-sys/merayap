/**
 * Google Apps Script: pulls beta/vendor applications from Supabase into this Sheet.
 * Setup (once):
 *  1. In the Sheet: Extensions > Apps Script, paste this file.
 *  2. Project Settings > Script properties: add SUPABASE_URL (https://xxxx.supabase.co), SUPABASE_ANON_KEY (the public anon key) and EXPORT_SECRET (same value inserted into app_secrets).
 *  3. Run syncApplications once and authorise. Triggers > Add trigger > syncApplications > Time-driven > every 15 minutes.
 * Never paste the secret into this file or commit it.
 */
function syncApplications() {
  const p = PropertiesService.getScriptProperties();
  const res = UrlFetchApp.fetch(p.getProperty('SUPABASE_URL') + '/rest/v1/rpc/export_applications', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { apikey: p.getProperty('SUPABASE_ANON_KEY'), Authorization: 'Bearer ' + p.getProperty('SUPABASE_ANON_KEY') },
    payload: JSON.stringify({ p_secret: p.getProperty('EXPORT_SECRET') }),
  });
  if (res.getResponseCode() !== 200) throw new Error('Sync gagal: ' + res.getContentText());
  const rows = JSON.parse(res.getContentText());
  const ss = SpreadsheetApp.getActive();
  write_(ss.getSheetByName('Beta tester'), rows.filter(r => r.kind === 'beta'), ['player_no', 'name', 'phone', 'email', 'invite_code', 'status', 'created_at']);
  write_(ss.getSheetByName('Vendor'), rows.filter(r => r.kind === 'vendor'), ['id', 'name', 'phone', 'email', 'business_type', 'business_name', 'social_url', 'maps_url', 'status', 'created_at']);
}
// Only columns A..(n) are overwritten; keep your own notes in columns to the right of them.
function write_(sh, list, cols) {
  if (!sh) return;
  const data = list.map(r => cols.map(c => (c === 'phone' && r[c] ? '+' + r[c] : (r[c] == null ? '' : r[c]))));
  sh.getRange(2, 1, Math.max(sh.getMaxRows() - 1, 1), cols.length).clearContent();
  if (data.length) sh.getRange(2, 1, data.length, cols.length).setValues(data);
}
