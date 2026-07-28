export const ARTIFACT_COLUMNS = [
  'id',
  'category',
  'title',
  'date',
  'description',
  'driveFileId',
  'fileName',
  'mimeType',
  'status',
  'publicPermissionId',
  'createdAt',
  'updatedAt',
  'publishedAt',
];

export const ACCEPTED_FILE_TYPES = [
  'image/jpeg',
  'image/png',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-msvideo',
];

export const ACCEPT_ATTRIBUTE =
  '.jpg,.jpeg,.png,.pdf,.doc,.docx,.ppt,.pptx,.mp4,.webm,.mov,.avi';

export function categoryLabel(category) {
  return category === 'performance-task' ? 'Performance Task' : 'Written Work';
}

export function formatArtifactDate(value) {
  if (!value) return 'Date not set';
  const parts = value.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return value;
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])));
}

export function fileKind(mimeType = '') {
  if (mimeType.startsWith('image/')) return { icon: 'image', label: 'IMAGE', color: 'coral' };
  if (mimeType.startsWith('video/')) return { icon: 'video', label: 'VIDEO', color: 'purple' };
  if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) {
    return { icon: 'palette', label: 'SLIDES', color: 'yellow' };
  }
  if (mimeType.includes('word')) return { icon: 'book', label: 'DOC', color: 'blue' };
  if (mimeType.includes('pdf')) return { icon: 'file', label: 'PDF', color: 'green' };
  return { icon: 'file', label: 'FILE', color: 'blue' };
}

export function getDrivePreviewUrl(fileId) {
  return fileId ? `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview` : '#';
}

export function getDriveDownloadUrl(fileId) {
  return fileId
    ? `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`
    : '#';
}

export function parseDriveFileId(value = '') {
  const input = value.trim();
  if (/^[a-zA-Z0-9_-]{20,}$/.test(input)) return input;

  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/d\/([a-zA-Z0-9_-]+)/,
  ];
  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match) return match[1];
  }
  return '';
}

export function rowToArtifact(row = []) {
  return ARTIFACT_COLUMNS.reduce((artifact, key, index) => {
    artifact[key] = row[index] || '';
    return artifact;
  }, {});
}

export function artifactToRow(artifact) {
  return ARTIFACT_COLUMNS.map((key) => artifact[key] || '');
}

export function sortArtifacts(items) {
  return [...items].sort((a, b) => {
    const aDate = a.publishedAt || a.date || '';
    const bDate = b.publishedAt || b.date || '';
    return bDate.localeCompare(aDate);
  });
}

export function isAcceptedFile(file) {
  return Boolean(file && ACCEPTED_FILE_TYPES.includes(file.type));
}
