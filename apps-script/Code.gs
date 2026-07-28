const SHEET_NAME = 'Artifacts';
const PROFILE_SHEET_NAME = 'Profile';
const PROFILE_TEXT_KEYS = [
  'name',
  'shortName',
  'grade',
  'tagline',
  'introduction',
  'mantra',
  'photoFileId',
  'updatedAt',
];
// photoPermissionId is stored in the Sheet but deliberately kept out of the public feed.
const PROFILE_LIST_KEYS = ['quickFacts', 'sections'];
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
    profile: getProfile_(),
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

/**
 * Reads the editable profile details from the `Profile` tab.
 * Returns null when the tab is missing or empty so the site keeps its bundled defaults.
 */
function getProfile_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PROFILE_SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 2) {
    return null;
  }

  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getDisplayValues();
  const profile = {};

  values.forEach(function (row) {
    const key = String(row[0] || '').trim();
    if (!key) return;
    const value = String(row[1] == null ? '' : row[1]);

    if (PROFILE_LIST_KEYS.indexOf(key) !== -1) {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) profile[key] = parsed;
      } catch (error) {
        // A hand-edited cell can be malformed. Skip it rather than break the feed.
      }
      return;
    }

    if (PROFILE_TEXT_KEYS.indexOf(key) !== -1) {
      profile[key] = value;
    }
  });

  return Object.keys(profile).length > 0 ? profile : null;
}

function isSafeCallback_(callback) {
  return /^[A-Za-z_$][0-9A-Za-z_$]{0,100}$/.test(callback);
}
