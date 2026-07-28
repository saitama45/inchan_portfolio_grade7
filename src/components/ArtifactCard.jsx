import Icon from './Icon';
import {
  categoryLabel,
  fileKind,
  formatArtifactDate,
  getDriveDownloadUrl,
  getDrivePreviewUrl,
} from '../lib/artifacts';

export default function ArtifactCard({ artifact, onPreview }) {
  const kind = fileKind(artifact.mimeType);
  const isDemo = artifact.status === 'demo';
  const previewUrl = getDrivePreviewUrl(artifact.driveFileId);
  const downloadUrl = getDriveDownloadUrl(artifact.driveFileId);

  return (
    <article className="artifact-card">
      <div className={`artifact-cover cover-${kind.color}`}>
        <span className="file-illustration">
          <Icon name={kind.icon} size={34} />
        </span>
        <span className="file-extension">{kind.label}</span>
        <span className="tape tape-left" />
      </div>
      <div className="artifact-content">
        <div className="artifact-meta">
          <span>{categoryLabel(artifact.category)}</span>
          <time dateTime={artifact.date}>{formatArtifactDate(artifact.date)}</time>
        </div>
        <h3>{artifact.title}</h3>
        <p>{artifact.description}</p>
        <div className="artifact-file">
          <Icon name="file" size={17} />
          <span title={artifact.fileName}>{artifact.fileName}</span>
        </div>
        <div className="artifact-actions">
          {isDemo ? (
            <span className="demo-note">Sample entry</span>
          ) : (
            <>
              <button className="text-button" onClick={() => onPreview(artifact)} type="button">
                <Icon name="external" size={16} />
                Preview
              </button>
              <a className="text-button" href={downloadUrl} rel="noreferrer" target="_blank">
                <Icon name="download" size={16} />
                Download
              </a>
              <a className="sr-only" href={previewUrl}>
                Open {artifact.title}
              </a>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
