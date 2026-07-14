import { useState } from 'react';
import { User, CheckCircle } from 'lucide-react';
import { getInitials, getParticipantColor } from '../utils/formatters.js';

export default function IdentitySelector({ participants, chatName, onSelect }) {
  const [selected, setSelected] = useState(null);

  const handleConfirm = () => {
    if (selected) onSelect(selected);
  };

  return (
    <div className="identity-screen">
      <div className="identity-card">
        <div className="identity-icon" aria-hidden="true">
          <User size={32} />
        </div>
        <h1 className="identity-title">Which participant are you?</h1>
        <p className="identity-sub">
          {chatName ? `In "${chatName}"` : 'Select your name to position messages correctly.'}
        </p>

        <ul className="identity-list" role="list">
          {participants.map((name) => {
            const color = getParticipantColor(name);
            const isSelected = selected === name;
            return (
              <li key={name}>
                <button
                  className={`identity-option ${isSelected ? 'identity-option--selected' : ''}`}
                  onClick={() => setSelected(name)}
                  aria-pressed={isSelected}
                >
                  <div
                    className="identity-avatar"
                    style={{ background: color }}
                    aria-hidden="true"
                  >
                    {getInitials(name)}
                  </div>
                  <span className="identity-name">{name}</span>
                  {isSelected && (
                    <CheckCircle
                      size={20}
                      className="identity-check"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <button
          className="btn-primary"
          style={{ width: '100%', marginTop: 8 }}
          onClick={handleConfirm}
          disabled={!selected}
        >
          Open chat
        </button>
      </div>

      <style>{`
        .identity-screen {
          min-height: 100vh;
          min-height: 100dvh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-page);
          padding: 24px 16px;
        }

        .identity-card {
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          padding: 32px 24px;
          max-width: 400px;
          width: 100%;
          box-shadow: var(--shadow-lg);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }

        .identity-icon {
          width: 64px;
          height: 64px;
          background: rgba(91,110,240,0.1);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--brand-primary);
        }

        .identity-title {
          font-size: 1.25rem;
          text-align: center;
        }

        .identity-sub {
          font-size: 0.875rem;
          color: var(--text-secondary);
          text-align: center;
          margin-top: -8px;
        }

        .identity-list {
          list-style: none;
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .identity-option {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 14px;
          border-radius: var(--radius-md);
          border: 1.5px solid var(--border-light);
          background: var(--bg-page);
          text-align: left;
          cursor: pointer;
          transition: border-color var(--transition-fast), background var(--transition-fast);
        }

        .identity-option:hover {
          border-color: var(--brand-primary);
          background: rgba(91,110,240,0.04);
        }

        .identity-option--selected {
          border-color: var(--brand-primary);
          background: rgba(91,110,240,0.08);
        }

        .identity-avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 700;
          font-size: 0.9rem;
          flex-shrink: 0;
        }

        .identity-name {
          flex: 1;
          font-weight: 500;
          font-size: 0.95rem;
        }

        .identity-check {
          color: var(--brand-primary);
          flex-shrink: 0;
        }
      `}</style>
    </div>
  );
}
