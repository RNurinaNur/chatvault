import { useState } from 'react';
import { Lock } from 'lucide-react';
import ChatHeader from './ChatHeader.jsx';
import MessageList from './MessageList.jsx';
import SearchPanel from './SearchPanel.jsx';
import ChatInfoPanel from './ChatInfoPanel.jsx';
import IdentitySelector from './IdentitySelector.jsx';
import { useMessageSearch } from '../hooks/useMessageSearch.js';

export default function ChatViewer({
  messages,
  participants,
  chatName,
  selectedIdentity,
  archiveStats,
  isSample,
  darkMode,
  onToggleDark,
  onBack,
  onChangeIdentity,
  onClearArchive,
}) {
  const [showInfo, setShowInfo] = useState(false);
  const [changingIdentity, setChangingIdentity] = useState(false);
  const search = useMessageSearch(messages);

  const isGroup = participants.length > 2;

  if (changingIdentity) {
    return (
      <IdentitySelector
        participants={participants}
        chatName={chatName}
        onSelect={(identity) => {
          onChangeIdentity(identity);
          setChangingIdentity(false);
        }}
      />
    );
  }

  return (
    <div className="chat-screen">
      <ChatHeader
        chatName={chatName}
        participants={participants}
        selectedIdentity={selectedIdentity}
        onBack={onBack}
        onSearch={search.open}
        onInfo={() => setShowInfo(true)}
        darkMode={darkMode}
        onToggleDark={onToggleDark}
      />

      {search.isOpen && <SearchPanel search={search} />}

      <MessageList
        messages={messages}
        participants={participants}
        selectedIdentity={selectedIdentity}
        searchQuery={search.isOpen ? search.query : ''}
        highlightedIndex={search.isOpen ? search.currentMessageIndex : null}
        isGroup={isGroup}
      />

      {/* Read-only bar */}
      <div className="readonly-bar" role="note" aria-label="Read-only archive">
        <Lock size={14} aria-hidden="true" />
        <span>This is a read-only chat archive.</span>
        {isSample && (
          <span style={{ marginLeft: 'auto', fontSize: '0.72rem', color: 'var(--brand-primary)', fontStyle: 'normal', fontWeight: 600 }}>
            Sample mode
          </span>
        )}
      </div>

      {/* Info panel */}
      {showInfo && (
        <ChatInfoPanel
          messages={messages}
          participants={participants}
          chatName={chatName}
          selectedIdentity={selectedIdentity}
          archiveStats={archiveStats}
          onClose={() => setShowInfo(false)}
          onChangeIdentity={() => { setShowInfo(false); setChangingIdentity(true); }}
          onClearArchive={() => { setShowInfo(false); onClearArchive(); }}
        />
      )}
    </div>
  );
}
