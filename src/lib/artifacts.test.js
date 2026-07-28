import { describe, expect, it } from 'vitest';
import {
  ARTIFACT_COLUMNS,
  artifactToRow,
  categoryLabel,
  fileKind,
  formatArtifactDate,
  getDriveDownloadUrl,
  getDrivePreviewUrl,
  isAcceptedFile,
  parseDriveFileId,
  rowToArtifact,
  sortArtifacts,
} from './artifacts';

describe('artifact helpers', () => {
  it('formats date-only values without shifting the calendar day', () => {
    expect(formatArtifactDate('2026-07-28')).toBe('Jul 28, 2026');
  });

  it('parses common Google Drive links and raw IDs', () => {
    const id = '1AbCdEfGhIjKlMnOpQrStUvWxYz';
    expect(parseDriveFileId(`https://drive.google.com/file/d/${id}/view`)).toBe(id);
    expect(parseDriveFileId(`https://drive.google.com/open?id=${id}`)).toBe(id);
    expect(parseDriveFileId(id)).toBe(id);
    expect(parseDriveFileId('not a drive link')).toBe('');
  });

  it('round-trips a metadata Sheet row', () => {
    const artifact = Object.fromEntries(
      ARTIFACT_COLUMNS.map((column) => [column, `${column}-value`]),
    );
    expect(rowToArtifact(artifactToRow(artifact))).toEqual(artifact);
  });

  it('sorts newest published work first', () => {
    const items = [
      { id: 'old', date: '2026-01-01', publishedAt: '2026-02-01T00:00:00Z' },
      { id: 'new', date: '2026-01-01', publishedAt: '2026-05-01T00:00:00Z' },
    ];
    expect(sortArtifacts(items).map((item) => item.id)).toEqual(['new', 'old']);
  });

  it('builds public Drive URLs safely', () => {
    expect(getDrivePreviewUrl('file id')).toContain('file%20id/preview');
    expect(getDriveDownloadUrl('file id')).toContain('id=file%20id');
  });

  it('recognizes supported file categories', () => {
    expect(fileKind('application/pdf').label).toBe('PDF');
    expect(fileKind('video/mp4').label).toBe('VIDEO');
    expect(categoryLabel('performance-task')).toBe('Performance Task');
    expect(isAcceptedFile({ type: 'image/png' })).toBe(true);
    expect(isAcceptedFile({ type: 'application/zip' })).toBe(false);
  });
});
