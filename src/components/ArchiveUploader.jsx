import { useRef, useState, useCallback } from 'react';
import { Upload, Shield, FileText, Image, Video, Mic, FileImage, File, Phone, Smile, Lock } from 'lucide-react';

const SUPPORTED_ITEMS = [
  { icon: <FileText size={16} />, label: 'Text messages' },
  { icon: <Image size={16} />, label: 'Photos' },
  { icon: <Video size={16} />, label: 'Videos' },
  { icon: <Mic size={16} />, label: 'Voice notes' },
  { icon: <File size={16} />, label: 'Documents (PDF, DOCX, etc.)' },
  { icon: <FileImage size={16} />, label: 'Stickers & GIFs' },
  { icon: <Phone size={16} />, label: 'Call notices' },
  { icon: <Smile size={16} />, label: 'Emoji & multi-line messages' },
];

export default function ArchiveUploader({ onFileSelect, onSampleLoad }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = useCallback((file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.zip') && file.type !== 'application/zip' && file.type !== 'application/x-zip-compressed') {
      alert('Please select a .zip file exported from your messaging app.');
      return;
    }
    onFileSelect(file);
  }, [onFileSelect]);

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };

  return (
    <div className="uploader-screen">
      {/* Header */}
      <header className="uploader-header">
        <div className="uploader-logo">
          <div className="logo-icon" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="10" fill="#5B6EF0" />
              <path d="M8 22 L8 11 Q8 9 10 9 L22 9 Q24 9 24 11 L24 19 Q24 21 22 21 L13 21 L8 26 Z" fill="white" fillOpacity="0.95"/>
              <circle cx="13" cy="15" r="1.5" fill="#5B6EF0" />
              <circle cx="16" cy="15" r="1.5" fill="#5B6EF0" />
              <circle cx="19" cy="15" r="1.5" fill="#5B6EF0" />
            </svg>
          </div>
          <span className="logo-text">ChatVault</span>
        </div>
        <p className="uploader-tagline">View your chat archives — privately, locally</p>
      </header>

      <main className="uploader-main">
        {/* Privacy notice */}
        <div className="privacy-banner" role="note">
          <Lock size={18} className="privacy-icon" aria-hidden="true" />
          <span>Your archive stays on this device. Nothing is uploaded.</span>
        </div>

        {/* Upload area */}
        <div
          className={`upload-area ${isDragging ? 'upload-area--dragging' : ''}`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          aria-label="Select your chat export ZIP file"
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
        >
          <div className="upload-icon-wrap" aria-hidden="true">
            <Upload size={28} />
          </div>
          <p className="upload-title">Select your chat export ZIP</p>
          <p className="upload-sub">Drag & drop or tap to browse</p>
          <input
            ref={inputRef}
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            onChange={handleInputChange}
            style={{ display: 'none' }}
            aria-hidden="true"
          />
        </div>

        <div className="uploader-actions">
          <button
            className="btn-primary"
            onClick={() => inputRef.current?.click()}
            aria-label="Select chat export file"
          >
            <Upload size={18} aria-hidden="true" />
            Select chat export
          </button>
          <button
            className="btn-secondary"
            onClick={onSampleLoad}
            aria-label="Try a sample conversation"
          >
            Try sample
          </button>
        </div>

        {/* Supported content */}
        <section className="supported-section" aria-labelledby="supported-heading">
          <h2 id="supported-heading" className="section-title">Supported content</h2>
          <ul className="supported-list" role="list">
            {SUPPORTED_ITEMS.map(({ icon, label }) => (
              <li key={label} className="supported-item">
                <span className="supported-icon" aria-hidden="true">{icon}</span>
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* How to export */}
        <section className="howto-section" aria-labelledby="howto-heading">
          <h2 id="howto-heading" className="section-title">How to export your chat</h2>
          <ol className="howto-list" role="list">
            <li>Open a chat in your messaging app</li>
            <li>Tap the contact name or group name at the top</li>
            <li>Scroll down and choose <strong>Export Chat</strong></li>
            <li>Choose <strong>Attach Media</strong> to include photos and videos</li>
            <li>Share the resulting .zip file to this page</li>
          </ol>
          <p className="howto-note">
            The archive is processed entirely on your device. No data leaves your browser.
          </p>
        </section>

        {/* Privacy details */}
        <section className="privacy-section" aria-labelledby="privacy-heading">
          <div className="privacy-section-header">
            <Shield size={18} aria-hidden="true" />
            <h2 id="privacy-heading">Privacy details</h2>
          </div>
          <ul className="privacy-list" role="list">
            <li>Files stay in browser memory only during your session</li>
            <li>Nothing is uploaded to any server</li>
            <li>Closing the tab or clearing the archive removes all data</li>
            <li>Media URLs are temporary and expire with your session</li>
            <li>You are in full control of your archive at all times</li>
          </ul>
        </section>

        <p className="disclaimer">
          ChatVault is an independent archive viewer and is not affiliated with, endorsed by, or sponsored by WhatsApp LLC or Meta Platforms, Inc.
        </p>
      </main>

      <style>{`
        .uploader-screen {
          min-height: 100vh;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          padding-bottom: 40px;
        }

        .uploader-header {
          background: linear-gradient(135deg, #5B6EF0 0%, #8B5CF6 100%);
          color: white;
          padding: 40px 24px 32px;
          padding-top: calc(40px + env(safe-area-inset-top, 0px));
          text-align: center;
        }

        .uploader-logo {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 10px;
        }

        .logo-text {
          font-size: 1.8rem;
          font-weight: 800;
          letter-spacing: -0.5px;
        }

        .uploader-tagline {
          font-size: 1rem;
          opacity: 0.85;
          max-width: 300px;
          margin: 0 auto;
          line-height: 1.4;
        }

        .uploader-main {
          flex: 1;
          max-width: 540px;
          width: 100%;
          margin: 0 auto;
          padding: 24px 16px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .privacy-banner {
          background: #ECFDF5;
          color: #065F46;
          border: 1px solid #A7F3D0;
          border-radius: var(--radius-md);
          padding: 12px 16px;
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 0.9rem;
          font-weight: 500;
        }

        [data-theme="dark"] .privacy-banner {
          background: rgba(6,212,160,0.1);
          color: #34D399;
          border-color: rgba(6,212,160,0.25);
        }

        .privacy-icon { flex-shrink: 0; }

        .upload-area {
          background: var(--bg-upload);
          border: 2px dashed var(--bg-upload-border);
          border-radius: var(--radius-lg);
          padding: 40px 24px;
          text-align: center;
          cursor: pointer;
          transition: border-color var(--transition-fast), background var(--transition-fast);
        }

        .upload-area:hover, .upload-area:focus-visible {
          border-color: var(--brand-primary);
          background: rgba(91,110,240,0.04);
        }

        .upload-area--dragging {
          border-color: var(--brand-primary);
          background: rgba(91,110,240,0.08);
        }

        .upload-icon-wrap {
          width: 60px;
          height: 60px;
          background: rgba(91,110,240,0.12);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 16px;
          color: var(--brand-primary);
        }

        .upload-title {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 4px;
        }

        .upload-sub {
          font-size: 0.85rem;
          color: var(--text-muted);
        }

        .uploader-actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          justify-content: center;
        }

        .section-title {
          font-size: 0.85rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text-muted);
          margin-bottom: 12px;
        }

        .supported-section, .howto-section, .privacy-section {
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          padding: 18px 16px;
          box-shadow: var(--shadow-sm);
        }

        .supported-list {
          list-style: none;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        .supported-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .supported-icon {
          color: var(--brand-primary);
          flex-shrink: 0;
        }

        .howto-list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 8px;
          counter-reset: steps;
        }

        .howto-list li {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 0.875rem;
          color: var(--text-secondary);
          counter-increment: steps;
          line-height: 1.4;
        }

        .howto-list li::before {
          content: counter(steps);
          background: var(--brand-primary);
          color: white;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.72rem;
          font-weight: 700;
          flex-shrink: 0;
          margin-top: 1px;
        }

        .howto-note {
          font-size: 0.8rem;
          color: var(--text-muted);
          margin-top: 12px;
          font-style: italic;
        }

        .privacy-section-header {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--brand-primary);
          margin-bottom: 12px;
        }

        .privacy-section-header h2 {
          font-size: 0.85rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text-muted);
        }

        .privacy-list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .privacy-list li {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          font-size: 0.85rem;
          color: var(--text-secondary);
          line-height: 1.4;
        }

        .privacy-list li::before {
          content: '✓';
          color: var(--color-success);
          font-weight: 700;
          flex-shrink: 0;
        }

        .disclaimer {
          font-size: 0.72rem;
          color: var(--text-muted);
          text-align: center;
          line-height: 1.5;
        }

        @media (max-width: 400px) {
          .supported-list {
            grid-template-columns: 1fr;
          }
          .uploader-actions {
            flex-direction: column;
          }
          .uploader-actions button {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
