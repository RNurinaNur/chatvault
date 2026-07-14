import { useState } from 'react';
import { Calendar, AlertCircle } from 'lucide-react';
import { DATE_FORMATS } from '../utils/dateParser.js';

const FORMAT_OPTIONS = [
  { value: DATE_FORMATS.DMY, label: 'Day / Month / Year', example: '14/07/2025' },
  { value: DATE_FORMATS.MDY, label: 'Month / Day / Year', example: '07/14/2025' },
  { value: DATE_FORMATS.YMD, label: 'Year / Month / Day', example: '2025-07-14' },
];

export default function DateFormatSelector({ onConfirm }) {
  const [selected, setSelected] = useState(null);

  return (
    <div className="date-format-screen">
      <div className="date-format-card">
        <div className="dfs-icon" aria-hidden="true">
          <AlertCircle size={32} />
        </div>
        <h1 className="dfs-title">Date format unclear</h1>
        <p className="dfs-sub">
          We couldn't automatically determine the date format in your export.
          Please choose the format your device uses.
        </p>

        <ul className="dfs-list" role="list">
          {FORMAT_OPTIONS.map(({ value, label, example }) => (
            <li key={value}>
              <button
                className={`dfs-option ${selected === value ? 'dfs-option--selected' : ''}`}
                onClick={() => setSelected(value)}
                aria-pressed={selected === value}
              >
                <Calendar size={18} aria-hidden="true" />
                <div>
                  <div className="dfs-label">{label}</div>
                  <div className="dfs-example">{example}</div>
                </div>
              </button>
            </li>
          ))}
        </ul>

        <button
          className="btn-primary"
          style={{ width: '100%', marginTop: 8 }}
          onClick={() => selected && onConfirm(selected)}
          disabled={!selected}
        >
          Continue
        </button>
      </div>

      <style>{`
        .date-format-screen {
          min-height: 100vh;
          min-height: 100dvh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-page);
          padding: 24px 16px;
        }

        .date-format-card {
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          padding: 32px 24px;
          max-width: 400px;
          width: 100%;
          box-shadow: var(--shadow-lg);
          display: flex;
          flex-direction: column;
          gap: 16px;
          align-items: center;
          text-align: center;
        }

        .dfs-icon {
          color: var(--color-warning);
          background: rgba(245,158,11,0.1);
          width: 64px;
          height: 64px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .dfs-title { font-size: 1.2rem; }
        .dfs-sub { font-size: 0.875rem; color: var(--text-secondary); line-height: 1.5; }

        .dfs-list { list-style: none; width: 100%; display: flex; flex-direction: column; gap: 8px; }

        .dfs-option {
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
          transition: border-color var(--transition-fast);
        }

        .dfs-option:hover { border-color: var(--brand-primary); }
        .dfs-option--selected { border-color: var(--brand-primary); background: rgba(91,110,240,0.08); }

        .dfs-option svg { color: var(--brand-primary); flex-shrink: 0; }

        .dfs-label { font-weight: 500; font-size: 0.9rem; }
        .dfs-example { font-size: 0.78rem; color: var(--text-muted); margin-top: 2px; font-family: var(--font-mono); }
      `}</style>
    </div>
  );
}
