import { FileText, ExternalLink } from 'lucide-react';
import { getFileIcon, truncateFilename } from '../utils/formatters.js';

export default function DocumentMessage({ filename, src, mimeType, mediaNotFound }) {
  const ext = filename?.split('.').pop()?.toUpperCase() || 'FILE';
  const icon = getFileIcon(filename);
  const displayName = truncateFilename(filename || 'Document', 28);

  if (mediaNotFound || !src) {
    return (
      <div className="document-card" aria-label={`Document: ${filename || 'file'} — not available`}>
        <span className="document-icon" aria-hidden="true">{icon}</span>
        <div className="document-info">
          <div className="document-name">{displayName}</div>
          <div className="document-meta">Not included in export</div>
        </div>
      </div>
    );
  }

  return (
    <div className="document-card" role="group" aria-label={`Document: ${filename}`}>
      <span className="document-icon" aria-hidden="true">{icon}</span>
      <div className="document-info">
        <div className="document-name">{displayName}</div>
        <div className="document-meta">{ext} document</div>
      </div>
      <a
        href={src}
        download={filename}
        className="document-open"
        aria-label={`Open ${filename}`}
        onClick={(e) => e.stopPropagation()}
      >
        <ExternalLink size={16} aria-hidden="true" />
      </a>
    </div>
  );
}
