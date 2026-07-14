import { useRef, useEffect, useCallback, useState, useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import MessageBubble from './MessageBubble.jsx';
import DateSeparator from './DateSeparator.jsx';
import { getParticipantColor, getInitials } from '../utils/formatters.js';

const BATCH_SIZE = 80;

export default function MessageList({
  messages,
  participants,
  selectedIdentity,
  searchQuery,
  highlightedIndex,
  isGroup,
}) {
  const containerRef = useRef(null);
  const highlightRef = useRef(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [renderCount, setRenderCount] = useState(BATCH_SIZE);

  // Render messages in batches for performance with large archives
  const visibleMessages = useMemo(
    () => messages.slice(0, renderCount),
    [messages, renderCount]
  );

  // Load more as user scrolls up (prepend = infinite scroll up)
  // For simplicity: load more when render count < total
  useEffect(() => {
    if (renderCount < messages.length) {
      // Auto-expand to full when list is small enough, else user scrolls
      if (messages.length <= 500) {
        setRenderCount(messages.length);
      }
    }
  }, [messages.length, renderCount]);

  // Scroll to bottom on new archive load
  useEffect(() => {
    setRenderCount(Math.min(BATCH_SIZE, messages.length));
  }, [messages]);

  useEffect(() => {
    // After setting render count, scroll to bottom
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages.length === visibleMessages.length]);

  // Scroll to highlighted search result
  useEffect(() => {
    if (highlightedIndex !== null && highlightRef.current) {
      highlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedIndex]);

  // Show/hide scroll-to-bottom button
  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distanceFromBottom > 300);

    // Load more messages when scrolled to top (for large archives)
    if (el.scrollTop < 100 && renderCount < messages.length) {
      const prevHeight = el.scrollHeight;
      setRenderCount(prev => Math.min(prev + BATCH_SIZE, messages.length));
      // Maintain scroll position after prepending
      requestAnimationFrame(() => {
        if (containerRef.current) {
          const newHeight = containerRef.current.scrollHeight;
          containerRef.current.scrollTop += newHeight - prevHeight;
        }
      });
    }
  }, [renderCount, messages.length]);

  const scrollToBottom = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: containerRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, []);

  // Build flat render list with date separators
  const renderItems = useMemo(() => {
    const items = [];
    let lastDateKey = null;
    let lastSender = null;

    for (let i = 0; i < visibleMessages.length; i++) {
      const msg = visibleMessages[i];
      const origIndex = messages.indexOf(msg);

      // Date separator
      if (msg.dateKey && msg.dateKey !== lastDateKey) {
        items.push({ type: 'separator', key: `sep-${msg.dateKey}`, dateText: msg.dateText });
        lastDateKey = msg.dateKey;
        lastSender = null;
      }

      // Determine if this is first in sender group
      const isFirstInGroup = lastSender !== msg.sender || msg.isSystem;
      if (!msg.isSystem) lastSender = msg.sender;

      items.push({
        type: 'message',
        key: msg.id,
        msg,
        origIndex,
        isFirstInGroup,
      });
    }

    return items;
  }, [visibleMessages, messages]);

  return (
    <>
      <div
        ref={containerRef}
        className="message-list"
        onScroll={handleScroll}
        role="log"
        aria-label="Chat messages"
        aria-live="polite"
        tabIndex={0}
      >
        {/* Load more indicator */}
        {renderCount < messages.length && (
          <div style={{ textAlign: 'center', padding: '12px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            Scroll up to load earlier messages…
          </div>
        )}

        {renderItems.map((item) => {
          if (item.type === 'separator') {
            return <DateSeparator key={item.key} dateText={item.dateText} />;
          }

          const { msg, origIndex, isFirstInGroup } = item;
          const isHighlighted = origIndex === highlightedIndex;

          return (
            <div
              key={item.key}
              ref={isHighlighted ? highlightRef : null}
              className={`message-row ${msg.isOutgoing ? 'outgoing' : ''} ${isFirstInGroup ? 'first-in-group' : ''}`}
            >
              {/* Avatar for group chats (incoming only) */}
              {isGroup && !msg.isOutgoing && !msg.isSystem && (
                <div
                  className="message-avatar"
                  style={{
                    background: isFirstInGroup ? getParticipantColor(msg.sender) : 'transparent',
                    color: 'white',
                  }}
                  aria-hidden="true"
                >
                  {isFirstInGroup ? getInitials(msg.sender) : ''}
                </div>
              )}

              <MessageBubble
                message={msg}
                showSender={isFirstInGroup}
                isGroup={isGroup}
                isHighlighted={isHighlighted}
                searchQuery={searchQuery}
              />
            </div>
          );
        })}
      </div>

      {showScrollBtn && (
        <button
          className="scroll-to-bottom"
          onClick={scrollToBottom}
          aria-label="Scroll to latest message"
        >
          <ChevronDown size={22} aria-hidden="true" />
        </button>
      )}
    </>
  );
}
