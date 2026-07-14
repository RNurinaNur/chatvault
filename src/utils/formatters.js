/**
 * formatters.js
 * Display formatting helpers for the UI.
 */

export function formatDuration(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

export function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0]?.toUpperCase() || '?';
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Highlight matching text in a string.
 * Returns array of { text, highlight } segments.
 */
export function highlightText(text, query) {
  if (!text || !query) return [{ text: text || '', highlight: false }];
  try {
    const escaped = escapeRegex(query);
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = text.split(regex);
    return parts.map(part => ({
      text: part,
      highlight: regex.test(part),
    }));
  } catch {
    return [{ text, highlight: false }];
  }
}

export function pluralize(count, singular, plural) {
  return `${count.toLocaleString()} ${count === 1 ? singular : (plural || singular + 's')}`;
}

/**
 * Truncate filename for display
 */
export function getFileIcon(filename) {
  const ext = filename?.split('.').pop()?.toLowerCase() || '';
  const icons = {
    pdf: '📄', docx: '📝', doc: '📝',
    xlsx: '📊', xls: '📊',
    pptx: '📊', ppt: '📊',
    txt: '📄', zip: '🗜️',
    vcf: '👤',
  };
  return icons[ext] || '📎';
}

export function truncateFilename(name, maxLen = 30) {
  if (!name || name.length <= maxLen) return name;
  const ext = name.includes('.') ? '.' + name.split('.').pop() : '';
  const base = name.slice(0, name.length - ext.length);
  return base.slice(0, maxLen - ext.length - 3) + '...' + ext;
}

/**
 * Get a consistent color for a participant name (for avatars).
 */
const AVATAR_COLORS = [
  '#2196F3', '#9C27B0', '#E91E63', '#00BCD4',
  '#4CAF50', '#FF9800', '#F44336', '#3F51B5',
];

export function getParticipantColor(name) {
  if (!name) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
