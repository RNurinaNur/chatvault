import { useState } from 'react';
import { X, ImageOff } from 'lucide-react';

export default function PhotoMessage({ src, caption, timeText, mediaNotFound, alt }) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (mediaNotFound || !src || imgError) {
    return (
      <div className="media-omitted" aria-label="Photo not available">
        <ImageOff size={18} aria-hidden="true" />
        <span>Media was not included in this export.</span>
      </div>
    );
  }

  return (
    <>
      <div
        className="photo-container"
        onClick={() => setLightboxOpen(true)}
        role="button"
        tabIndex={0}
        aria-label={caption ? `Photo: ${caption}. Tap to expand` : 'Photo. Tap to expand'}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setLightboxOpen(true); }}
      >
        <img
          src={src}
          alt={alt || caption || 'Photo'}
          onError={() => setImgError(true)}
          loading="lazy"
        />
      </div>

      {lightboxOpen && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            className="lightbox-close"
            onClick={(e) => { e.stopPropagation(); setLightboxOpen(false); }}
            aria-label="Close photo viewer"
          >
            <X size={22} aria-hidden="true" />
          </button>
          <img
            src={src}
            alt={alt || caption || 'Photo'}
            onClick={(e) => e.stopPropagation()}
          />
          {caption && <p className="lightbox-caption">{caption}</p>}
          {timeText && <p className="lightbox-time">{timeText}</p>}
        </div>
      )}
    </>
  );
}
