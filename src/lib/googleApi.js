import { config } from '../config';
import {
  ACCEPTED_FILE_TYPES,
  ARTIFACT_COLUMNS,
  artifactToRow,
  parseDriveFileId,
  rowToArtifact,
} from './artifacts';
import {
  PROFILE_COLUMNS,
  PROFILE_SHEET_NAME,
  normalizeProfile,
  profileToRows,
  rowsToProfile,
} from './profileData';

const GIS_SRC = 'https://accounts.google.com/gsi/client';
const SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/spreadsheets',
].join(' ');
const SHEET_NAME = 'Artifacts';

let gisPromise;

function loadGoogleIdentity() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gisPromise) return gisPromise;

  gisPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', () => reject(new Error('Google sign-in could not load.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Google sign-in could not load.'));
    document.head.appendChild(script);
  });

  return gisPromise;
}

export async function requestGoogleAccess() {
  await loadGoogleIdentity();
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: config.googleClientId,
      scope: SCOPES,
      callback: (response) => {
        if (response.error) {
          reject(new Error(response.error_description || 'Google authorization was cancelled.'));
          return;
        }
        resolve(response.access_token);
      },
      error_callback: () => reject(new Error('Google authorization did not finish.')),
    });
    client.requestAccessToken({ prompt: 'consent' });
  });
}

export function revokeGoogleAccess(token) {
  if (token && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(token);
  }
}

async function apiFetch(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body && !(options.body instanceof Blob)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message = body?.error?.message || `Google request failed (${response.status}).`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

export function getGoogleUser(token) {
  return apiFetch('https://openidconnect.googleapis.com/v1/userinfo', token);
}

function sheetsUrl(path) {
  return `https://sheets.googleapis.com/v4/spreadsheets/${config.spreadsheetId}${path}`;
}

async function ensureHeaderRow(token, sheetName, range, columns) {
  const header = await apiFetch(
    sheetsUrl(`/values/${encodeURIComponent(`${sheetName}!${range}`)}`),
    token,
  );
  const current = header.values?.[0] || [];
  if (current.join('|') === columns.join('|')) return;

  if (current.some(Boolean)) {
    throw new Error(
      `The ${sheetName} sheet has unexpected columns. Use the header row from SETUP.md.`,
    );
  }

  await apiFetch(
    sheetsUrl(`/values/${encodeURIComponent(`${sheetName}!${range}`)}?valueInputOption=RAW`),
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [columns] }),
    },
  );
}

/** Creates the Artifacts and Profile tabs (and their headers) if they are missing. */
export async function ensureWorkbook(token) {
  const spreadsheet = await apiFetch(
    sheetsUrl('?fields=sheets.properties(title,sheetId)'),
    token,
  );
  const titles = new Set(
    (spreadsheet.sheets || []).map((sheet) => sheet.properties?.title).filter(Boolean),
  );

  const requests = [SHEET_NAME, PROFILE_SHEET_NAME]
    .filter((title) => !titles.has(title))
    .map((title) => ({ addSheet: { properties: { title } } }));

  if (requests.length > 0) {
    await apiFetch(sheetsUrl(':batchUpdate'), token, {
      method: 'POST',
      body: JSON.stringify({ requests }),
    });
  }

  await ensureHeaderRow(token, SHEET_NAME, 'A1:M1', ARTIFACT_COLUMNS);
  await ensureHeaderRow(token, PROFILE_SHEET_NAME, 'A1:B1', PROFILE_COLUMNS);
}

export async function readProfile(token) {
  const result = await apiFetch(
    sheetsUrl(`/values/${encodeURIComponent(`${PROFILE_SHEET_NAME}!A2:B`)}`),
    token,
  );
  return normalizeProfile(rowsToProfile(result.values || []));
}

export async function saveProfile(token, profile) {
  const rows = profileToRows(profile);
  const lastRow = rows.length + 1;

  await apiFetch(
    sheetsUrl(
      `/values/${encodeURIComponent(
        `${PROFILE_SHEET_NAME}!A2:B${lastRow}`,
      )}?valueInputOption=RAW`,
    ),
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ values: rows }),
    },
  );

  // Drop anything left over from a previous, longer layout of the tab.
  await apiFetch(
    sheetsUrl(
      `/values/${encodeURIComponent(`${PROFILE_SHEET_NAME}!A${lastRow + 1}:B`)}:clear`,
    ),
    token,
    { method: 'POST', body: JSON.stringify({}) },
  ).catch(() => {});
}

export async function listManagedArtifacts(token) {
  const result = await apiFetch(
    sheetsUrl(`/values/${encodeURIComponent(`${SHEET_NAME}!A2:M`)}`),
    token,
  );
  return (result.values || [])
    .map((row, index) => ({ ...rowToArtifact(row), _rowNumber: index + 2 }))
    .filter((artifact) => artifact.id);
}

export async function appendArtifact(token, artifact) {
  await apiFetch(
    sheetsUrl(
      `/values/${encodeURIComponent(`${SHEET_NAME}!A:M`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    ),
    token,
    {
      method: 'POST',
      body: JSON.stringify({ values: [artifactToRow(artifact)] }),
    },
  );
}

export async function updateArtifact(token, artifact) {
  if (!artifact._rowNumber) throw new Error('The portfolio entry row could not be found.');
  await apiFetch(
    sheetsUrl(
      `/values/${encodeURIComponent(`${SHEET_NAME}!A${artifact._rowNumber}:M${artifact._rowNumber}`)}?valueInputOption=RAW`,
    ),
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [artifactToRow(artifact)] }),
    },
  );
}

function driveUrl(path) {
  return `https://www.googleapis.com/drive/v3${path}`;
}

export async function uploadFileToDrive(token, file, onProgress = () => {}) {
  const startResponse = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(file.size),
        'X-Upload-Content-Type': file.type,
      },
      body: JSON.stringify({
        name: file.name,
        mimeType: file.type,
        parents: [config.driveFolderId],
      }),
    },
  );

  if (!startResponse.ok) {
    const body = await startResponse.json().catch(() => ({}));
    throw new Error(body?.error?.message || 'Could not start the Drive upload.');
  }

  const uploadUrl = startResponse.headers.get('Location');
  if (!uploadUrl) throw new Error('Google Drive did not return an upload session.');

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', uploadUrl);
    request.setRequestHeader('Authorization', `Bearer ${token}`);
    request.setRequestHeader('Content-Type', file.type);
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    });
    request.addEventListener('load', () => {
      if (request.status >= 200 && request.status < 300) {
        resolve(JSON.parse(request.responseText));
      } else {
        const body = JSON.parse(request.responseText || '{}');
        reject(new Error(body?.error?.message || 'The Drive upload failed.'));
      }
    });
    request.addEventListener('error', () => reject(new Error('The Drive upload was interrupted.')));
    request.send(file);
  });
}

export async function copyDriveFile(token, driveLink) {
  const fileId = parseDriveFileId(driveLink);
  if (!fileId) throw new Error('Enter a valid Google Drive file link or file ID.');

  const source = await apiFetch(
    driveUrl(
      `/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,capabilities(canCopy)&supportsAllDrives=true`,
    ),
    token,
  );
  if (!source.capabilities?.canCopy) {
    throw new Error('This Drive file cannot be copied. Check that you own it or can download it.');
  }
  if (!ACCEPTED_FILE_TYPES.includes(source.mimeType)) {
    throw new Error('That Drive file type is not supported by this portfolio.');
  }

  return apiFetch(
    driveUrl(`/files/${encodeURIComponent(fileId)}/copy?fields=id,name,mimeType`),
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        name: source.name,
        parents: [config.driveFolderId],
      }),
    },
  );
}

export async function createPublicPermission(token, fileId) {
  return apiFetch(
    driveUrl(`/files/${encodeURIComponent(fileId)}/permissions?fields=id`),
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
        allowFileDiscovery: false,
      }),
    },
  );
}

export function removePublicPermission(token, fileId, permissionId) {
  return apiFetch(
    driveUrl(
      `/files/${encodeURIComponent(fileId)}/permissions/${encodeURIComponent(permissionId)}`,
    ),
    token,
    { method: 'DELETE' },
  );
}

export function trashDriveFile(token, fileId) {
  return apiFetch(driveUrl(`/files/${encodeURIComponent(fileId)}`), token, {
    method: 'PATCH',
    body: JSON.stringify({ trashed: true }),
  });
}
