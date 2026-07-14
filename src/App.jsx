import { useState, useEffect } from 'react';
import './styles/variables.css';
import './styles/global.css';
import './styles/chat.css';

import { useChatArchive } from './hooks/useChatArchive.js';
import ArchiveUploader from './components/ArchiveUploader.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import ErrorMessage from './components/ErrorMessage.jsx';
import IdentitySelector from './components/IdentitySelector.jsx';
import DateFormatSelector from './components/DateFormatSelector.jsx';
import ChatViewer from './components/ChatViewer.jsx';

function TextFileSelector({ textFiles, onSelect }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-page)', padding: '24px' }}>
      <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', padding: '32px 24px', maxWidth: 400, width: '100%', boxShadow: 'var(--shadow-lg)' }}>
        <h2 style={{ marginBottom: 8 }}>Multiple chat files found</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: 20 }}>
          Select the chat file to view:
        </p>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {textFiles.map((f) => (
            <li key={f.path}>
              <button
                onClick={() => onSelect(f)}
                style={{
                  width: '100%', padding: '12px 14px', borderRadius: 'var(--radius-md)',
                  border: '1.5px solid var(--border-light)', background: 'var(--bg-page)',
                  textAlign: 'left', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 500,
                  color: 'var(--text-primary)',
                }}
              >
                {f.filename || f.path}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  const archive = useChatArchive();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e) => setDarkMode(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const {
    phase, error, loadingStage, loadingProgress,
    textFiles, messages, participants, chatName,
    selectedIdentity, archiveStats, isSample,
  } = archive;

  return (
    <div id="app-root">
      {phase === 'upload' && (
        <ArchiveUploader
          onFileSelect={archive.loadZip}
          onSampleLoad={archive.loadSample}
        />
      )}
      {phase === 'loading' && (
        <LoadingScreen stage={loadingStage} progress={loadingProgress} />
      )}
      {phase === 'select_file' && (
        <TextFileSelector textFiles={textFiles} onSelect={archive.selectTextFile} />
      )}
      {phase === 'date_format' && (
        <DateFormatSelector onConfirm={archive.confirmDateFormat} />
      )}
      {phase === 'identity' && (
        <IdentitySelector
          participants={participants}
          chatName={chatName}
          onSelect={archive.selectIdentity}
        />
      )}
      {phase === 'chat' && (
        <ChatViewer
          messages={messages}
          participants={participants}
          chatName={chatName}
          selectedIdentity={selectedIdentity}
          archiveStats={archiveStats}
          isSample={isSample}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode(d => !d)}
          onBack={archive.clearArchive}
          onChangeIdentity={archive.changeIdentity}
          onClearArchive={archive.clearArchive}
        />
      )}
      {phase === 'error' && (
        <ErrorMessage error={error} onRetry={archive.clearArchive} />
      )}
    </div>
  );
}
