import { Check, CheckCheck, Phone, MapPin, UserX, ImageOff } from 'lucide-react';
import { MESSAGE_TYPES } from '../utils/messageTypes.js';
import { highlightText, getParticipantColor } from '../utils/formatters.js';
import PhotoMessage from './PhotoMessage.jsx';
import VideoMessage from './VideoMessage.jsx';
import VoiceNotePlayer from './VoiceNotePlayer.jsx';
import DocumentMessage from './DocumentMessage.jsx';
import StickerMessage from './StickerMessage.jsx';

function HighlightedText({ text, query }) {
  if (!text) return null;
  if (!query) return <span>{text}</span>;

  const parts = highlightText(text, query);
  return (
    <>
      {parts.map((part, i) =>
        part.highlight
          ? <mark key={i} className="search-highlight">{part.text}</mark>
          : <span key={i}>{part.text}</span>
      )}
    </>
  );
}

function BubbleMeta({ timeText, isOutgoing }) {
  return (
    <div className="bubble-meta">
      <span className="bubble-time">{timeText}</span>
      {isOutgoing && (
        <span className="bubble-status" aria-label="Delivered">
          <CheckCheck size={14} aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

export default function MessageBubble({
  message,
  showSender,
  isGroup,
  isHighlighted,
  searchQuery,
}) {
  const { type, text, sender, timeText, isOutgoing, isSystem, mediaFileName, mediaUrl, mimeType, mediaNotFound } = message;

  // System messages
  if (isSystem) {
    const icon = type === MESSAGE_TYPES.MISSED_CALL ? <Phone size={13} aria-hidden="true" /> : null;
    return (
      <div className="system-message" role="note">
        <div className="system-message-text">
          {icon && <span style={{ marginRight: 4 }}>{icon}</span>}
          {text}
        </div>
      </div>
    );
  }

  const bubbleClass = `bubble ${isOutgoing ? 'outgoing' : 'incoming'}${isHighlighted ? ' highlighted' : ''}`;
  const senderColor = !isOutgoing ? getParticipantColor(sender) : undefined;

  // Render media content
  const renderMedia = () => {
    switch (type) {
      case MESSAGE_TYPES.IMAGE:
        return (
          <PhotoMessage
            src={mediaUrl}
            caption={text}
            timeText={timeText}
            mediaNotFound={mediaNotFound}
            alt={mediaFileName}
          />
        );
      case MESSAGE_TYPES.VIDEO:
        return (
          <VideoMessage
            src={mediaUrl}
            caption={text}
            mediaNotFound={mediaNotFound}
            mimeType={mimeType}
          />
        );
      case MESSAGE_TYPES.VOICE_NOTE:
      case MESSAGE_TYPES.AUDIO:
        return (
          <VoiceNotePlayer
            src={mediaUrl}
            mimeType={mimeType}
            mediaNotFound={mediaNotFound}
            filename={mediaFileName}
          />
        );
      case MESSAGE_TYPES.DOCUMENT:
        return (
          <DocumentMessage
            filename={mediaFileName}
            src={mediaUrl}
            mimeType={mimeType}
            mediaNotFound={mediaNotFound}
          />
        );
      case MESSAGE_TYPES.STICKER:
        return (
          <StickerMessage
            src={mediaUrl}
            mediaNotFound={mediaNotFound}
            alt={mediaFileName}
          />
        );
      case MESSAGE_TYPES.GIF:
        if (mediaNotFound || !mediaUrl) {
          return (
            <div className="media-omitted">
              <ImageOff size={16} aria-hidden="true" />
              <span>GIF not available</span>
            </div>
          );
        }
        return (
          <img
            src={mediaUrl}
            alt="GIF"
            loading="lazy"
            style={{ maxWidth: 260, maxHeight: 220, borderRadius: 8, display: 'block' }}
          />
        );
      case MESSAGE_TYPES.LOCATION:
        return (
          <div className="media-omitted">
            <MapPin size={16} aria-hidden="true" />
            <span>Location shared</span>
          </div>
        );
      case MESSAGE_TYPES.CONTACT:
        return (
          <div className="media-omitted">
            <span>👤</span>
            <span>{mediaFileName || 'Contact card'}</span>
          </div>
        );
      case MESSAGE_TYPES.DELETED:
        return (
          <span className="bubble-text" style={{ fontStyle: 'italic', opacity: 0.6 }}>
            <UserX size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} aria-hidden="true" />
            This message was deleted
          </span>
        );
      case MESSAGE_TYPES.MEDIA_OMITTED:
        return (
          <div className="media-omitted">
            <ImageOff size={16} aria-hidden="true" />
            <span>Media was not included in this export.</span>
          </div>
        );
      default:
        return null;
    }
  };

  const hasMedia = [
    MESSAGE_TYPES.IMAGE,
    MESSAGE_TYPES.VIDEO,
    MESSAGE_TYPES.STICKER,
    MESSAGE_TYPES.GIF,
  ].includes(type);

  const isSticker = type === MESSAGE_TYPES.STICKER;
  const bubbleExtra = hasMedia ? ' media-bubble' : '';
  const stickerExtra = isSticker && !mediaNotFound && mediaUrl ? ' sticker-bubble' : '';

  return (
    <div className={bubbleClass + bubbleExtra + stickerExtra} role="article" aria-label={`Message from ${sender || 'unknown'} at ${timeText}`}>
      {/* Group sender name */}
      {isGroup && !isOutgoing && showSender && sender && (
        <div className="bubble-sender" style={{ color: senderColor }} aria-label={`From ${sender}`}>
          {sender}
        </div>
      )}

      {/* Media */}
      {renderMedia()}

      {/* Text (caption or body) */}
      {text && type !== MESSAGE_TYPES.DELETED && (
        <p className="bubble-text">
          <HighlightedText text={text} query={searchQuery} />
        </p>
      )}

      {/* Metadata */}
      {type !== MESSAGE_TYPES.STICKER && (
        <BubbleMeta timeText={timeText} isOutgoing={isOutgoing} />
      )}
    </div>
  );
}
