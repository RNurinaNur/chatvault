import { useState } from 'react';
import { X, User, Trash2, Image, Film, FileText, Link2, Info, Smile, Play, ZoomIn } from 'lucide-react';
import { getChatStats } from '../utils/chatParser.js';
import { formatFileSize, getInitials, getParticipantColor, truncateFilename } from '../utils/formatters.js';
import { MESSAGE_TYPES } from '../utils/messageTypes.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

const URL_RE = /https?:\/\/[^\s<>"']+/gi;

function extractLinks(messages) {
  const links = [];
  for (const msg of messages) {
    if (!msg.text) continue;
    const found = msg.text.match(URL_RE);
    if (found) {
      for (const url of found) {
        links.push({ url, sender: msg.sender, timeText: msg.timeText, dateText: msg.dateText });
      }
    }
  }
  return links;
}

function mediaOfType(messages, ...types) {
  return messages.filter(m => types.includes(m.type) && m.mediaFileName);
}

// ── Sub-tab components ────────────────────────────────────────────────────────

function MediaLightbox({ item, onClose }) {
  const isVideo = item.type === MESSAGE_TYPES.VIDEO;
  return (
    <div className="info-lightbox" onClick={onClose} role="dialog" aria-modal="true" aria-label="Media viewer">
      <button className="info-lightbox-close" onClick={onClose} aria-label="Close">
        <X size={22} aria-hidden="true" />
      </button>
      <div className="info-lightbox-content" onClick={e => e.stopPropagation()}>
        {isVideo ? (
          <video
            src={item.mediaUrl}
            controls
            autoPlay
            playsInline
            className="info-lightbox-media"
            aria-label={item.mediaFileName}
          />
        ) : (
          <img
            src={item.mediaUrl}
            className="info-lightbox-media"
            alt={item.mediaFileName}
          />
        )}
        {item.mediaFileName && (
          <p className="info-lightbox-caption">{item.mediaFileName}</p>
        )}
      </div>
    </div>
  );
}

function MediaGrid({ items }) {
  const [viewing, setViewing] = useState(null);

  if (!items.length) {
    return <Empty icon={<Image size={28} />} text="No photos or videos" />;
  }
  return (
    <>
      <div className="info-media-grid">
        {items.map((msg, i) => {
          const isVideo = msg.type === MESSAGE_TYPES.VIDEO;
          return (
            <div
              key={msg.id || i}
              className="info-media-thumb"
              title={msg.mediaFileName}
              role={msg.mediaUrl ? "button" : undefined}
              tabIndex={msg.mediaUrl ? 0 : undefined}
              onClick={() => msg.mediaUrl && setViewing(msg)}
              onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && msg.mediaUrl) setViewing(msg); }}
              aria-label={msg.mediaUrl ? `Open ${isVideo ? 'video' : 'photo'}` : undefined}
            >
              {msg.mediaUrl ? (
                <>
                  {isVideo ? (
                    <video src={msg.mediaUrl} className="info-thumb-img" preload="none" muted aria-label={msg.mediaFileName} />
                  ) : (
                    <img src={msg.mediaUrl} className="info-thumb-img" loading="lazy" alt={msg.mediaFileName} />
                  )}
                  <div className="info-thumb-overlay" aria-hidden="true">
                    {isVideo ? <Play size={18} /> : <ZoomIn size={16} />}
                  </div>
                </>
              ) : (
                <div className="info-thumb-missing">
                  {isVideo ? <Film size={18} /> : <Image size={18} />}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {viewing && <MediaLightbox item={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

function StickerGrid({ items }) {
  const [viewing, setViewing] = useState(null);

  if (!items.length) {
    return <Empty icon={<span style={{fontSize:'1.8rem'}}>🎴</span>} text="No stickers" />;
  }
  return (
    <>
      <div className="info-media-grid">
        {items.map((msg, i) => (
          <div
            key={msg.id || i}
            className="info-media-thumb info-media-sticker"
            title={msg.mediaFileName}
            role={msg.mediaUrl ? "button" : undefined}
            tabIndex={msg.mediaUrl ? 0 : undefined}
            onClick={() => msg.mediaUrl && setViewing(msg)}
            onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && msg.mediaUrl) setViewing(msg); }}
            aria-label={msg.mediaUrl ? "View sticker" : undefined}
          >
            {msg.mediaUrl ? (
              <>
                <img src={msg.mediaUrl} className="info-thumb-img info-thumb-sticker" loading="lazy" alt="Sticker" />
                <div className="info-thumb-overlay" aria-hidden="true">
                  <ZoomIn size={16} />
                </div>
              </>
            ) : (
              <div className="info-thumb-missing">
                <span style={{fontSize:'1.2rem'}}>🎴</span>
              </div>
            )}
          </div>
        ))}
      </div>
      {viewing && <MediaLightbox item={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

function DocsList({ items }) {
  if (!items.length) {
    return <Empty icon={<FileText size={28} />} text="No documents" />;
  }
  return (
    <div className="info-doc-list">
      {items.map((msg, i) => (
        <div key={msg.id || i} className="info-doc-row">
          <span className="info-doc-icon" aria-hidden="true">📎</span>
          <div className="info-doc-meta">
            <div className="info-doc-name">{truncateFilename(msg.mediaFileName, 32)}</div>
            <div className="info-doc-sub">{msg.sender} · {msg.timeText}</div>
          </div>
          {msg.mediaUrl && (
            <a
              href={msg.mediaUrl}
              download={msg.mediaFileName}
              className="info-doc-open"
              aria-label={`Open ${msg.mediaFileName}`}
              onClick={e => e.stopPropagation()}
            >
              ↓
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

function LinksList({ links }) {
  if (!links.length) {
    return <Empty icon={<Link2 size={28} />} text="No links shared" />;
  }
  return (
    <div className="info-doc-list">
      {links.map((l, i) => (
        <div key={i} className="info-doc-row">
          <span className="info-doc-icon" aria-hidden="true">🔗</span>
          <div className="info-doc-meta">
            <a
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              className="info-link-url"
            >
              {l.url.length > 50 ? l.url.slice(0, 50) + '…' : l.url}
            </a>
            <div className="info-doc-sub">{l.sender} · {l.timeText}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function StatsList({ stats, dateRange, archiveStats, participants, selectedIdentity, onChangeIdentity, onClearArchive }) {
  return (
    <div>
      {/* Participants */}
      <div className="info-section-label">Participants</div>
      <div style={{ padding: '8px 16px 12px', borderBottom: '1px solid var(--border-light)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {participants.map(name => {
            const color = getParticipantColor(name);
            const isMe = name === selectedIdentity;
            return (
              <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 30, height: 30, borderRadius: '50%',
                  background: color, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', color: 'white', fontSize: '0.72rem',
                  fontWeight: 700, flexShrink: 0,
                }}>
                  {getInitials(name)}
                </div>
                <span style={{ flex: 1, fontSize: '0.875rem', fontWeight: isMe ? 600 : 400 }}>
                  {name}{isMe ? ' (you)' : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Counts */}
      <div className="info-section-label">Statistics</div>
      {[
        ['Messages', stats.totalMessages.toLocaleString()],
        ['Photos', stats.photos.toLocaleString()],
        ['Videos', stats.videos.toLocaleString()],
        ['Voice & audio', stats.voiceNotes.toLocaleString()],
        ['Documents', stats.documents.toLocaleString()],
        ['Date range', dateRange],
        archiveStats ? ['Archive size', formatFileSize(archiveStats.zipSize)] : null,
        archiveStats ? ['Files in ZIP', archiveStats.fileCount.toLocaleString()] : null,
      ].filter(Boolean).map(([label, value]) => (
        <div className="info-stat" key={label}>
          <span className="info-stat-label">{label}</span>
          <span className="info-stat-value" style={{ fontSize: '0.85rem' }}>{value}</span>
        </div>
      ))}

      {/* Actions */}
      <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--border-light)', marginTop: 8 }}>
        <button className="btn-secondary" style={{ width: '100%', gap: 8 }} onClick={onChangeIdentity}>
          <User size={15} aria-hidden="true" />
          Change my identity
        </button>
        <button
          className="btn-secondary"
          style={{ width: '100%', gap: 8, color: 'var(--color-error, #E53E3E)', borderColor: 'var(--color-error, #E53E3E)' }}
          onClick={onClearArchive}
        >
          <Trash2 size={15} aria-hidden="true" />
          Clear archive
        </button>
      </div>
      <p style={{ padding: '0 16px 16px', fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
        All data is stored only in your browser's memory and is never uploaded anywhere.
      </p>
    </div>
  );
}

function Empty({ icon, text }) {
  return (
    <div className="info-empty">
      <span className="info-empty-icon">{icon}</span>
      <span className="info-empty-text">{text}</span>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

const TABS = [
  { id: 'info',     label: 'Info',     Icon: Info },
  { id: 'media',    label: 'Media',    Icon: Image },
  { id: 'stickers', label: 'Stickers', Icon: Smile },
  { id: 'docs',     label: 'Docs',     Icon: FileText },
  { id: 'links',    label: 'Links',    Icon: Link2 },
];

export default function ChatInfoPanel({
  messages,
  participants,
  chatName,
  selectedIdentity,
  archiveStats,
  onClose,
  onChangeIdentity,
  onClearArchive,
}) {
  const [activeTab, setActiveTab] = useState('info');

  const stats = getChatStats(messages, participants);
  const dateRange = stats.dateRange
    ? `${stats.dateRange.start.toLocaleDateString()} – ${stats.dateRange.end.toLocaleDateString()}`
    : 'Unknown';

  const mediaItems   = mediaOfType(messages, MESSAGE_TYPES.IMAGE, MESSAGE_TYPES.VIDEO);
  const stickerItems = mediaOfType(messages, MESSAGE_TYPES.STICKER, MESSAGE_TYPES.GIF);
  const docItems   = mediaOfType(messages, MESSAGE_TYPES.DOCUMENT);
  const links      = extractLinks(messages);

  return (
    <>
      <div className="info-panel-overlay" onClick={onClose} aria-hidden="true" />
      <aside className="info-panel" role="complementary" aria-label="Chat information">

        {/* Header */}
        <div className="info-panel-header">
          <span>{chatName || 'Chat info'}</span>
          <button className="btn-ghost" onClick={onClose} aria-label="Close info panel">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Tab bar */}
        <div className="info-tab-bar" role="tablist">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={activeTab === id}
              className={`info-tab-btn ${activeTab === id ? 'active' : ''}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={15} aria-hidden="true" />
              {label}
              {id === 'media'    && mediaItems.length   > 0 && <span className="info-tab-badge">{mediaItems.length}</span>}
              {id === 'stickers' && stickerItems.length > 0 && <span className="info-tab-badge">{stickerItems.length}</span>}
              {id === 'docs'  && docItems.length  > 0 && <span className="info-tab-badge">{docItems.length}</span>}
              {id === 'links' && links.length      > 0 && <span className="info-tab-badge">{links.length}</span>}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="info-tab-content" role="tabpanel">
          {activeTab === 'info'  && (
            <StatsList
              stats={stats}
              dateRange={dateRange}
              archiveStats={archiveStats}
              participants={participants}
              selectedIdentity={selectedIdentity}
              onChangeIdentity={onChangeIdentity}
              onClearArchive={onClearArchive}
            />
          )}
          {activeTab === 'media'    && <MediaGrid items={mediaItems} />}
          {activeTab === 'stickers' && <StickerGrid items={stickerItems} />}
          {activeTab === 'docs'  && <DocsList items={docItems} />}
          {activeTab === 'links' && <LinksList links={links} />}
        </div>

      </aside>
    </>
  );
}
