/**
 * chatParser.js
 * Parses WhatsApp exported chat .txt files into structured message objects.
 * Supports multiple export formats, multiline messages, media, and system events.
 */

import { MESSAGE_TYPES, getMessageTypeFromFilename } from './messageTypes.js';
import {
  DATE_FORMATS,
  parseDateParts,
  parseTimeParts,
  buildDate,
  inferDateFormat,
  formatDateDisplay,
  formatTimeDisplay,
  getDateKey,
} from './dateParser.js';

// ─── Regex patterns ───────────────────────────────────────────────────────────

// Strip Unicode directional / BOM characters
const UNICODE_JUNK = /[\u200E\u200F\u202A-\u202E\uFEFF\u200B]/g;

// Pattern pieces
// DATE: supports DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD, with / . - separators
const DATE_PART = '(\\d{1,4}[\\/.\\-]\\d{1,2}[\\/.\\-]\\d{2,4})';
// TIME: HH:MM or HH:MM:SS, optional AM/PM (with space before)
const TIME_PART = '(\\d{1,2}:\\d{2}(?::\\d{2})?(?:\\s*[AaPp][Mm])?)';
// Separator between fields
const SEP = '\\s*[-\u2013\u2014,]\\s*';

// Bracket format: [DD/MM/YYYY, HH:MM:SS AM] Sender: Message
// The time capture group ends before the ] so we need to handle ] explicitly
const BRACKET_REGEX = new RegExp(
  `^\\[${DATE_PART}${SEP}${TIME_PART}\\]\\s*(.+?):\\s?(.*)$`
);

// Standard format: DD/MM/YYYY, HH:MM - Sender: Message
const STANDARD_REGEX = new RegExp(
  `^${DATE_PART}${SEP}${TIME_PART}${SEP}(.+?):\\s?(.*)$`
);

// System message (no sender colon): DD/MM/YYYY, HH:MM - Some system text
// Also handles bracket format system messages
const SYSTEM_REGEX = new RegExp(
  `^(?:\\[)?${DATE_PART}${SEP}${TIME_PART}(?:\\])?${SEP}(.+)$`
);

// Media omitted patterns
const MEDIA_OMITTED_PATTERNS = [
  /^<[Mm]edia omitted>$/,
  /^<附件已省略>$/,  // Chinese
  /^\[sticker omitted\]$/i,
];

// Deleted message patterns
const DELETED_PATTERNS = [
  /^This message was deleted\.?$/i,
  /^You deleted this message\.?$/i,
  /^<This message was deleted>$/i,
];

// Missed call patterns
const MISSED_CALL_PATTERNS = [
  /missed (voice|video) call/i,
  /incoming (voice|video) call/i,
  /^(Voice|Video) call$/i,
];

// Encryption notice
const ENCRYPTION_PATTERNS = [
  /end-to-end encrypted/i,
  /Messages and calls are end-to-end encrypted/i,
];

// Group events
const GROUP_EVENT_PATTERNS = [
  /added/i,
  /removed/i,
  /left/i,
  /joined/i,
  /changed the subject/i,
  /changed this group/i,
  /changed the group/i,
  /pinned a message/i,
  /created group/i,
  /You were added/i,
  /Security code changed/i,
  /changed their phone number/i,
];

// Media filename reference patterns
const MEDIA_REF_PATTERNS = [
  /^(IMG|VID|AUD|PTT|STK|DOC|AUDIO|VIDEO)-[\d\-]+\.[\w]+$/i,
  /\.(jpg|jpeg|png|mp4|mov|opus|ogg|m4a|mp3|wav|pdf|docx|xlsx|pptx|webp|gif|vcf|3gp|aac|avi|mkv)$/i,
];

// Location link pattern
const LOCATION_PATTERN = /https?:\/\/maps\.google\.com|https?:\/\/goo\.gl\/maps/i;


// <attached: filename>, attached: filename (with optional angle brackets)
// Allow optional Unicode direction marks or whitespace before the opening bracket
const ATTACHED_PATTERN = /^[\s\u200E\u200F\u202A-\u202E\uFEFF\u200B]*<?(?:attached|attachment):\s*(.+?)>?[\s]*$/i;

// ─── Helper functions ─────────────────────────────────────────────────────────

/**
 * Strip Unicode directional characters and trim.
 */
function cleanLine(line) {
  return line.replace(UNICODE_JUNK, '').trimEnd();
}

/**
 * Try to match a line with bracket or standard format.
 * Returns { dateStr, timeStr, sender, text } or null.
 */
function matchMessageLine(line) {
  let m;

  m = line.match(BRACKET_REGEX);
  if (m) {
    return { dateStr: m[1], timeStr: m[2], sender: m[3].trim(), text: m[4] };
  }

  m = line.match(STANDARD_REGEX);
  if (m) {
    return { dateStr: m[1], timeStr: m[2], sender: m[3].trim(), text: m[4] };
  }

  return null;
}

/**
 * Try to match a system message line (no sender).
 */
function matchSystemLine(line) {
  // First try full message match (might accidentally include real sender)
  const standard = line.match(STANDARD_REGEX);
  if (standard) return null; // It's a real message

  const bracket = line.match(BRACKET_REGEX);
  if (bracket) return null;

  const m = line.match(SYSTEM_REGEX);
  if (m) {
    return { dateStr: m[1], timeStr: m[2], text: m[3].trim() };
  }
  return null;
}

// Known media extensions for quick detection
const MEDIA_EXTENSIONS = /\.(jpg|jpeg|png|mp4|mov|opus|ogg|m4a|mp3|wav|pdf|docx|xlsx|pptx|webp|gif|vcf|3gp|aac|avi|mkv|heic|heif|m4v)$/i;

/**
 * Detect media filename reference in message text.
 * Returns the extracted filename or null.
 *
 * Handles:
 *   <attached: filename.ext>
 *   attached: filename.ext
 *   filename.ext  (direct filename, no spaces)
 *   filename.ext (file attached)
 */
export function detectMediaReference(text) {
  if (!text || !text.trim()) return null;

  const trimmed = text.trim();

  // 1. Primary: <attached: filename> or attached: filename
  const attachedMatch = trimmed.match(ATTACHED_PATTERN);
  if (attachedMatch) {
    const fname = attachedMatch[1].trim().replace(/[<>]/g, '').trim();
    if (fname && MEDIA_EXTENSIONS.test(fname)) return fname;
    if (fname) return fname; // Return even if extension unknown
  }

  // 2. Direct filename with a media extension (no spaces in name)
  if (!trimmed.includes(' ') && MEDIA_EXTENSIONS.test(trimmed)) {
    return trimmed;
  }

  // 3. WhatsApp "file (file attached)" style or bare known-prefix filenames
  for (const pattern of MEDIA_REF_PATTERNS) {
    if (pattern.test(trimmed) && !trimmed.includes(' ')) {
      return trimmed;
    }
  }

  // 4. Inline: "filename.ext (file attached)" - filename before parenthetical
  const inlineMatch = trimmed.match(/^(\S+\.(jpg|jpeg|png|mp4|mov|opus|ogg|m4a|mp3|wav|pdf|docx|xlsx|pptx|webp|gif|vcf|3gp|aac|avi|mkv|heic|heif|m4v))\s*(?:\([^)]*\))?$/i);
  if (inlineMatch) return inlineMatch[1].trim();

  return null;
}

/**
 * Detect message type from text content.
 */
export function detectMessageType(text, mediaFileName) {
  if (!text && !mediaFileName) return MESSAGE_TYPES.TEXT;

  // Media reference in text
  if (mediaFileName) {
    return getMessageTypeFromFilename(mediaFileName);
  }

  // Check patterns
  for (const p of MEDIA_OMITTED_PATTERNS) {
    if (p.test(text.trim())) return MESSAGE_TYPES.MEDIA_OMITTED;
  }
  for (const p of DELETED_PATTERNS) {
    if (p.test(text.trim())) return MESSAGE_TYPES.DELETED;
  }
  for (const p of MISSED_CALL_PATTERNS) {
    if (p.test(text.trim())) return MESSAGE_TYPES.MISSED_CALL;
  }
  if (LOCATION_PATTERN.test(text)) return MESSAGE_TYPES.LOCATION;

  const mediaRef = detectMediaReference(text);
  if (mediaRef) return getMessageTypeFromFilename(mediaRef);

  return MESSAGE_TYPES.TEXT;
}

/**
 * Normalize a filename for comparison (lowercase, no extra spaces, decoded URI).
 */
export function normalizeFileName(name) {
  if (!name) return '';
  try {
    // Strip folder paths — use only the base filename
    const base = name.split('/').pop().split('\\').pop();
    return decodeURIComponent(base)
      .replace(UNICODE_JUNK, '')
      // Remove other invisible Unicode chars
      .replace(/[\u00AD\u034F\u2060\uFFA0]/g, '')
      .normalize('NFC')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  } catch {
    const base = name.split('/').pop().split('\\').pop();
    return base.toLowerCase().trim();
  }
}

/**
 * Extract all unique participant names from parsed messages.
 */
export function extractParticipants(messages) {
  const names = new Set();
  for (const msg of messages) {
    if (msg.sender && !msg.isSystem) names.add(msg.sender);
  }
  return Array.from(names).sort();
}

/**
 * Detect the export format by examining first few lines.
 * Returns 'bracket', 'standard', or null.
 */
export function detectExportFormat(lines) {
  for (const line of lines.slice(0, 20)) {
    const clean = cleanLine(line);
    if (!clean) continue;
    if (BRACKET_REGEX.test(clean)) return 'bracket';
    if (STANDARD_REGEX.test(clean)) return 'standard';
  }
  return null;
}

/**
 * Main chat text parser.
 * Returns { messages, participants, dateFormat, needsDateFormatSelection }
 */
export function parseChatText(rawText, providedDateFormat = null) {
  const lines = rawText.split('\n');
  const rawMessages = [];
  let current = null;
  const dateStrings = [];

  for (let i = 0; i < lines.length; i++) {
    const line = cleanLine(lines[i]);
    if (!line) continue;

    // Try to parse as a new message line
    const parsed = matchMessageLine(line);

    if (parsed) {
      // Save previous
      if (current) rawMessages.push(current);

      dateStrings.push(parsed.dateStr);
      const mediaFileName = detectMediaReference(parsed.text);

      current = {
        _raw: parsed,
        dateStr: parsed.dateStr,
        timeStr: parsed.timeStr,
        sender: parsed.sender,
        text: parsed.text,
        mediaFileName,
        isSystem: false,
      };
      continue;
    }

    // Try system message
    const sys = matchSystemLine(line);
    if (sys) {
      if (current) rawMessages.push(current);
      dateStrings.push(sys.dateStr);
      current = {
        _raw: sys,
        dateStr: sys.dateStr,
        timeStr: sys.timeStr,
        sender: null,
        text: sys.text,
        mediaFileName: null,
        isSystem: true,
      };
      continue;
    }

    // Continuation of previous message (multiline)
    if (current) {
      // Check if this continuation line is an attachment reference.
      // e.g. <attached: 00000011-PHOTO-2026-07-14-11-15-12.jpg>
      // If so, set mediaFileName and keep text empty rather than appending raw marker.
      const contMediaRef = detectMediaReference(line);
      if (contMediaRef && !current.mediaFileName) {
        current.mediaFileName = contMediaRef;
        // Do NOT append the raw <attached: ...> line to text
      } else if (contMediaRef && current.mediaFileName) {
        // Already has a media file — treat this line as caption/text
        current.text += (current.text ? '\n' : '') + line;
      } else {
        current.text += (current.text ? '\n' : '') + line;
      }
    }
  }

  if (current) rawMessages.push(current);

  // Infer date format if not provided
  let dateFormat = providedDateFormat;
  let needsDateFormatSelection = false;

  if (!dateFormat) {
    dateFormat = inferDateFormat(dateStrings);
    if (!dateFormat) {
      needsDateFormatSelection = true;
      dateFormat = DATE_FORMATS.DMY; // fallback
    }
  }

  // Build final message objects
  const messages = rawMessages.map((raw, idx) => {
    const dateParts = parseDateParts(raw.dateStr, dateFormat);
    const timeParts = parseTimeParts(raw.timeStr);
    const timestamp = buildDate(dateParts, timeParts);
    const dateKey = getDateKey(timestamp);

    const mediaFileName = raw.mediaFileName;
    const type = raw.isSystem
      ? detectSystemMessageType(raw.text)
      : detectMessageType(raw.text, mediaFileName);

    // Clean display text: remove raw attachment markers and media-omitted notices
    let displayText = raw.text || '';

    if (mediaFileName) {
      // Remove exact bare filename match
      if (displayText.trim() === mediaFileName) {
        displayText = '';
      } else {
        // Filter out any line that is an attachment marker or the bare filename
        displayText = displayText
          .split('\n')
          .filter(l => {
            const t = l.trim();
            if (!t) return false;
            if (ATTACHED_PATTERN.test(t)) return false;
            if (t === mediaFileName) return false;
            if (t.startsWith('<') && t.includes(mediaFileName)) return false;
            return true;
          })
          .join('\n')
          .trim();
      }
    }

    // Remove "<Media omitted>" from display text
    for (const p of MEDIA_OMITTED_PATTERNS) {
      if (p.test(displayText?.trim())) {
        displayText = '';
        break;
      }
    }

    // Final safety net: if text still starts with <attached: pattern, clear it
    if (displayText && /^[\s\u200E\u200F]*<?(?:attached|attachment):/i.test(displayText)) {
      displayText = '';
    }

    return {
      id: `msg-${idx}`,
      timestamp,
      dateKey,
      dateText: timestamp ? formatDateDisplay(timestamp) : raw.dateStr,
      timeText: timestamp ? formatTimeDisplay(timestamp) : raw.timeStr,
      sender: raw.sender,
      text: displayText,
      type,
      mediaFileName,
      mediaUrl: null,     // filled in later by mediaMatcher
      mimeType: null,     // filled in later
      isSystem: raw.isSystem,
      isOutgoing: false,  // set after user selects identity
    };
  });

  // Remove messages that have no content at all (empty timestamp-only lines)
  // Keep: system messages, messages with media, messages with text, media-omitted
  const validMessages = messages.filter(msg =>
    msg.isSystem ||
    msg.mediaFileName ||
    msg.type === MESSAGE_TYPES.MEDIA_OMITTED ||
    msg.type === MESSAGE_TYPES.DELETED ||
    (msg.text && msg.text.trim().length > 0)
  );

  const participants = extractParticipants(validMessages);

  return {
    messages: validMessages,
    participants,
    dateFormat,
    needsDateFormatSelection,
  };
}

/**
 * Classify system message type
 */
function detectSystemMessageType(text) {
  if (!text) return MESSAGE_TYPES.SYSTEM;
  for (const p of MISSED_CALL_PATTERNS) {
    if (p.test(text)) return MESSAGE_TYPES.MISSED_CALL;
  }
  for (const p of ENCRYPTION_PATTERNS) {
    if (p.test(text)) return MESSAGE_TYPES.SYSTEM;
  }
  for (const p of GROUP_EVENT_PATTERNS) {
    if (p.test(text)) return MESSAGE_TYPES.SYSTEM;
  }
  return MESSAGE_TYPES.SYSTEM;
}

/**
 * Mark messages as outgoing based on selected participant.
 */
export function applyIdentity(messages, selectedSender) {
  return messages.map(msg => ({
    ...msg,
    isOutgoing: msg.sender === selectedSender,
  }));
}

/**
 * Group messages by date key for rendering separators.
 */
export function groupMessagesByDate(messages) {
  const groups = [];
  let currentDate = null;
  let currentGroup = [];

  for (const msg of messages) {
    if (msg.dateKey !== currentDate) {
      if (currentGroup.length > 0) {
        groups.push({ dateKey: currentDate, dateText: currentGroup[0].dateText, messages: currentGroup });
      }
      currentDate = msg.dateKey;
      currentGroup = [msg];
    } else {
      currentGroup.push(msg);
    }
  }

  if (currentGroup.length > 0) {
    groups.push({ dateKey: currentDate, dateText: currentGroup[0].dateText, messages: currentGroup });
  }

  return groups;
}

/**
 * Get chat statistics
 */
export function getChatStats(messages, participants) {
  let photos = 0, videos = 0, voiceNotes = 0, audio = 0, documents = 0, stickers = 0;

  for (const msg of messages) {
    if (msg.isSystem) continue;
    switch (msg.type) {
      case MESSAGE_TYPES.IMAGE: photos++; break;
      case MESSAGE_TYPES.VIDEO: videos++; break;
      case MESSAGE_TYPES.VOICE_NOTE: voiceNotes++; break;
      case MESSAGE_TYPES.AUDIO: audio++; break;
      case MESSAGE_TYPES.DOCUMENT: documents++; break;
      case MESSAGE_TYPES.STICKER: stickers++; break;
    }
  }

  const nonSystem = messages.filter(m => !m.isSystem);
  const dates = messages.map(m => m.timestamp).filter(Boolean).sort((a, b) => a - b);

  return {
    totalMessages: nonSystem.length,
    photos,
    videos,
    voiceNotes: voiceNotes + audio,
    documents,
    stickers,
    participants,
    dateRange: dates.length > 0
      ? { start: dates[0], end: dates[dates.length - 1] }
      : null,
  };
}
