import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorMessage({ error, onRetry }) {
  return (
    <div className="error-screen" role="alert">
      <div className="error-content">
        <div className="error-icon" aria-hidden="true">
          <AlertCircle size={40} />
        </div>
        <h2 className="error-title">Something went wrong</h2>
        <p className="error-message">{error || 'An unexpected error occurred.'}</p>
        {onRetry && (
          <button className="btn-primary" onClick={onRetry}>
            <RefreshCw size={16} aria-hidden="true" />
            Try again
          </button>
        )}
      </div>

      <style>{`
        .error-screen {
          min-height: 100vh;
          min-height: 100dvh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-page);
          padding: 24px;
        }

        .error-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          max-width: 360px;
          text-align: center;
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          padding: 36px 28px;
          box-shadow: var(--shadow-lg);
        }

        .error-icon {
          color: var(--color-error);
        }

        .error-title {
          font-size: 1.2rem;
          color: var(--text-primary);
        }

        .error-message {
          font-size: 0.9rem;
          color: var(--text-secondary);
          line-height: 1.6;
        }
      `}</style>
    </div>
  );
}
