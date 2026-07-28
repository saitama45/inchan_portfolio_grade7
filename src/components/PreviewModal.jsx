import { useEffect } from 'react';
import Icon from './Icon';
import { getDrivePreviewUrl } from '../lib/artifacts';

export default function PreviewModal({ artifact, onClose }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('modal-open');
    };
  }, [onClose]);

  if (!artifact) return null;

  return (
    <div className="modal-backdrop" onMouseDown={onClose} role="presentation">
      <section
        aria-label={`Preview ${artifact.title}`}
        aria-modal="true"
        className="preview-modal"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="modal-header">
          <div>
            <span>Work preview</span>
            <h2>{artifact.title}</h2>
          </div>
          <button aria-label="Close preview" className="icon-button" onClick={onClose} type="button">
            <Icon name="close" />
          </button>
        </div>
        <iframe
          allow="autoplay"
          src={getDrivePreviewUrl(artifact.driveFileId)}
          title={`${artifact.title} preview`}
        />
        <p className="preview-help">
          Large videos can take a few minutes to finish processing in Google Drive.
        </p>
      </section>
    </div>
  );
}
