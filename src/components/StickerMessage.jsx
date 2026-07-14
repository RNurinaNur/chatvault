import { ImageOff } from 'lucide-react';

/**
 * StickerMessage — displays a WebP sticker with transparent background.
 * Stickers are rendered without a bubble background.
 */
export default function StickerMessage({ src, mediaNotFound, alt }) {
  if (mediaNotFound || !src) {
    return (
      <div className="media-omitted" aria-label="Sticker not available">
        <ImageOff size={18} aria-hidden="true" />
        <span>Sticker not included in this export.</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || 'Sticker'}
      className="sticker-img"
      loading="lazy"
      onError={(e) => {
        e.target.style.display = 'none';
        e.target.nextSibling && (e.target.nextSibling.style.display = 'flex');
      }}
    />
  );
}
