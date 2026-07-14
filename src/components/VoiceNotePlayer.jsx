import { Play, Pause, Mic, ExternalLink } from 'lucide-react';
import { useAudioPlayer } from '../hooks/useAudioPlayer.js';
import { formatDuration } from '../utils/formatters.js';

// Simple decorative waveform bars
const WAVEFORM_HEIGHTS = [
  8,14,20,24,28,24,20,16,24,30,28,24,20,16,
  12,18,26,30,26,20,14,10,16,22,28,26,20,14,
  10,8,14,20,24,20,14,10,
];

export default function VoiceNotePlayer({ src, mimeType, mediaNotFound, filename }) {
  const { isPlaying, currentTime, duration, speed, canPlay, error, toggle, seek, cycleSpeed } =
    useAudioPlayer(src, mimeType);

  if (mediaNotFound || !src) {
    return (
      <div className="voice-note media-omitted" aria-label="Voice note not available">
        <Mic size={20} aria-hidden="true" />
        <span>Voice note not included in this export</span>
      </div>
    );
  }

  if (error || canPlay === false) {
    return (
      <div className="voice-note-error">
        <p className="voice-note-error-msg">
          This audio format cannot be played by this browser.
        </p>
        {src && (
          <a
            href={src}
            download={filename || 'audio'}
            className="voice-note-download"
            aria-label="Download audio file"
          >
            <ExternalLink size={14} aria-hidden="true" />
            Open file
          </a>
        )}
      </div>
    );
  }

  const progress = duration > 0 ? currentTime / duration : 0;
  const playedBars = Math.round(progress * WAVEFORM_HEIGHTS.length);

  return (
    <div className="voice-note" role="region" aria-label="Voice note player">
      <button
        className="voice-note-play"
        onClick={toggle}
        aria-label={isPlaying ? 'Pause voice note' : 'Play voice note'}
      >
        {isPlaying ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
      </button>

      <div className="voice-note-body">
        {/* Decorative waveform */}
        <div className="voice-note-waveform" aria-hidden="true">
          {WAVEFORM_HEIGHTS.map((h, i) => (
            <div
              key={i}
              className={`waveform-bar ${i < playedBars ? 'played' : ''}`}
              style={{ height: `${h}px` }}
            />
          ))}
        </div>

        {/* Progress scrubber */}
        <input
          type="range"
          className="voice-note-progress"
          min={0}
          max={duration || 1}
          step={0.1}
          value={currentTime}
          onChange={(e) => seek(parseFloat(e.target.value))}
          aria-label="Seek voice note"
        />

        <div className="voice-note-times">
          <span>{formatDuration(currentTime)}</span>
          <span>{formatDuration(duration)}</span>
        </div>
      </div>

      <button
        className="voice-note-speed"
        onClick={cycleSpeed}
        aria-label={`Playback speed ${speed}x, tap to change`}
        title="Change playback speed"
      >
        {speed}×
      </button>

      <style>{`
        .voice-note-error {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 8px 4px;
          min-width: 200px;
        }

        .voice-note-error-msg {
          font-size: 0.8rem;
          color: var(--text-muted);
          font-style: italic;
        }

        .voice-note-download {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 0.78rem;
          color: var(--brand-primary);
          font-weight: 600;
          text-decoration: none;
        }

        .voice-note-download:hover { text-decoration: underline; }
      `}</style>
    </div>
  );
}
