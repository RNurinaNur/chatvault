import { ArrowLeft, Search, Info, Sun, Moon } from 'lucide-react';
import { getInitials, getParticipantColor } from '../utils/formatters.js';

export default function ChatHeader({
  chatName,
  participants,
  selectedIdentity,
  onBack,
  onSearch,
  onInfo,
  darkMode,
  onToggleDark,
}) {
  // For display: show the other participant's name in 2-person chat
  const displayName = chatName || 'Chat';
  const otherParticipants = participants.filter(p => p !== selectedIdentity);
  const avatarName = otherParticipants[0] || participants[0] || displayName;
  const avatarColor = getParticipantColor(avatarName);
  const initials = getInitials(avatarName);

  const subLabel = participants.length === 2
    ? otherParticipants[0] || participants[0]
    : `${participants.length} participants`;

  return (
    <header className="chat-header" role="banner">
      <button
        className="chat-header-btn"
        onClick={onBack}
        aria-label="Back to upload screen"
        title="Back"
      >
        <ArrowLeft size={22} aria-hidden="true" />
      </button>

      <div
        className="chat-header-avatar"
        style={{ background: avatarColor }}
        aria-hidden="true"
      >
        {initials}
      </div>

      <div className="chat-header-info">
        <div className="chat-header-name">{displayName}</div>
        <div className="chat-header-sub">{subLabel}</div>
      </div>

      <button
        className="chat-header-btn"
        onClick={onToggleDark}
        aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        title={darkMode ? 'Light mode' : 'Dark mode'}
      >
        {darkMode ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
      </button>

      <button
        className="chat-header-btn"
        onClick={onSearch}
        aria-label="Search messages"
        title="Search"
      >
        <Search size={20} aria-hidden="true" />
      </button>

      <button
        className="chat-header-btn"
        onClick={onInfo}
        aria-label="Chat information"
        title="Chat info"
      >
        <Info size={20} aria-hidden="true" />
      </button>
    </header>
  );
}
