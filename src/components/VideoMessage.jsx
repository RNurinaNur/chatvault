import { useState, useRef } from 'react';
import { VideoOff, Play } from 'lucide-react';

export default function VideoMessage({ src, caption, mediaNotFound, mimeType }) {
  const [videoError, setVideoError] = useState(false);
  const [canPlay, setCanPlay] = useState(null);
  const videoRef = useRef(null);

  if (mediaNotFound || !src) {
    return (
      <div className="media-omitted" aria-label="Video not available">
        <VideoOff size={18} aria-hidden="true" />
        <span>Media was not included in this export.</span>
      </div>
    );
  }

  if (videoError) {
    return (
      <div className="media-omitted" aria-label="Video cannot be played">
        <VideoOff size={18} aria-hidden="true" />
        <span>This video format cannot be played by this browser.</span>
      </div>
    );
  }

  return (
    <div className="video-container" aria-label={caption ? `Video: ${caption}` : 'Video'}>
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        onError={() => setVideoError(true)}
        onCanPlay={() => setCanPlay(true)}
        aria-label={caption || 'Video message'}
      >
        <source src={src} type={mimeType || 'video/mp4'} />
        Your browser does not support this video format.
      </video>
    </div>
  );
}
