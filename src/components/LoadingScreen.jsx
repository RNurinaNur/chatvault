export default function LoadingScreen({ stage = 'Loading…', progress = 0 }) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-content">
        <div className="loading-logo" aria-hidden="true">
          <svg width="48" height="48" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="10" fill="#5B6EF0" />
            <path d="M8 22 L8 11 Q8 9 10 9 L22 9 Q24 9 24 11 L24 19 Q24 21 22 21 L13 21 L8 26 Z" fill="white" fillOpacity="0.95"/>
            <circle cx="13" cy="15" r="1.5" fill="#5B6EF0" />
            <circle cx="16" cy="15" r="1.5" fill="#5B6EF0" />
            <circle cx="19" cy="15" r="1.5" fill="#5B6EF0" />
          </svg>
        </div>
        <p className="loading-stage">{stage}</p>
        <div className="loading-bar-wrap" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
          <div className="loading-bar" style={{ width: `${progress}%` }} />
        </div>
        <p className="loading-note">Processing on your device — nothing is uploaded</p>
      </div>

      <style>{`
        .loading-screen {
          min-height: 100vh;
          min-height: 100dvh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-page);
        }

        .loading-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          padding: 40px 24px;
          max-width: 320px;
          width: 100%;
          text-align: center;
        }

        .loading-logo {
          animation: pulse 2s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(0.96); }
        }

        @media (prefers-reduced-motion: reduce) {
          .loading-logo { animation: none; }
        }

        .loading-stage {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .loading-bar-wrap {
          width: 100%;
          height: 4px;
          background: var(--border-light);
          border-radius: 2px;
          overflow: hidden;
        }

        .loading-bar {
          height: 100%;
          background: linear-gradient(90deg, #5B6EF0, #8B5CF6);
          border-radius: 2px;
          transition: width 0.4s ease;
        }

        .loading-note {
          font-size: 0.8rem;
          color: var(--text-muted);
        }
      `}</style>
    </div>
  );
}
