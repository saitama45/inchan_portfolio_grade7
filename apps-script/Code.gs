const SHEET_NAME = 'Artifacts';
const PUBLIC_FIELDS = [
  'id',
  'category',
  'title',
  'date',
  'description',
  'driveFileId',
  'fileName',
  'mimeType',
  'status',
  'publishedAt',
];

/**
 * Public, read-only JSONP endpoint for the Render portfolio.
 * The deployment must execute as the owner and allow anonymous access.
 */
function doGet(event) {
  const callback = String(event && event.parameter && event.parameter.prefix || '');
  if (!isSafeCallback_(callback)) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: 'A valid JSONP callback is required.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const payload = {
    items: getPublishedArtifacts_(),
    generatedAt: new Date().toISOString(),
  };

  return ContentService
    .createTextOutput(`${callback}(${JSON.stringify(payload)});`)
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function getPublishedArtifacts_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 2) {
    return [];
  }

  const values = sheet
    .getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn())
    .getDisplayValues();
  const headers = values.shift();
  const indexes = headers.reduce((map, header, index) => {
    map[header] = index;
    return map;
  }, {});

  return values
    .filter((row) => row[indexes.status] === 'published')
    .map((row) => {
      return PUBLIC_FIELDS.reduce((item, field) => {
        item[field] = row[indexes[field]] || '';
        return item;
      }, {});
    })
    .sort((a, b) => String(b.publishedAt || b.date).localeCompare(String(a.publishedAt || a.date)));
}

function isSafeCallback_(callback) {
  return /^[A-Za-z_$][0-9A-Za-z_$]{0,100}$/.test(callback);
}
