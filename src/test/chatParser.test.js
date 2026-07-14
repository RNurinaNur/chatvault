import { describe, it, expect } from 'vitest';
import { parseChatText, detectMediaReference, extractParticipants, applyIdentity } from '../utils/chatParser.js';
import { DATE_FORMATS, inferDateFormat, parseDateParts, parseTimeParts } from '../utils/dateParser.js';
import { MESSAGE_TYPES } from '../utils/messageTypes.js';
import { normalizeFileName } from '../utils/chatParser.js';

// ─── Sample fake chat texts ───────────────────────────────────────────────────

const STANDARD_DMY = `
14/07/2025, 09:15 - Alice Smith: Hello there!
14/07/2025, 09:16 - Bob Jones: Hey! How are you?
14/07/2025, 09:17 - Alice Smith: Doing great, thanks!
`.trim();

const STANDARD_MDY = `
07/14/2025, 09:15 - Alice Smith: Hello there!
07/14/2025, 09:16 - Bob Jones: Hey!
`.trim();

const BRACKET_FORMAT = `
[14/07/2025, 09:15:00] Alice Smith: Bracket format test
[14/07/2025, 09:16:30] Bob Jones: Works great!
`.trim();

const TWELVE_HOUR = `
14/07/2025, 9:15 AM - Alice Smith: Good morning!
14/07/2025, 9:16 PM - Bob Jones: Good evening!
`.trim();

const MULTILINE = `
14/07/2025, 09:15 - Alice Smith: First line
Second line of same message
Third line too
14/07/2025, 09:16 - Bob Jones: Another message
`.trim();

const COLON_IN_MESSAGE = `
14/07/2025, 09:15 - Alice Smith: The time is: 3:30 PM today
14/07/2025, 09:16 - Bob Jones: Meeting at 10:00 AM
`.trim();

const GROUP_CHAT = `
14/07/2025, 09:15 - Alice Smith: Hello group!
14/07/2025, 09:16 - Bob Jones: Hi everyone!
14/07/2025, 09:17 - Carol White: Good morning!
`.trim();

const SYSTEM_MESSAGES = `
14/07/2025, 09:00 - Messages and calls are end-to-end encrypted. No one outside of this chat, not even ChatVault, can read or listen to them.
14/07/2025, 09:15 - Alice Smith: Hello!
14/07/2025, 09:16 - Bob Jones: missed voice call
`.trim();

const MEDIA_MESSAGES = `
14/07/2025, 09:15 - Alice Smith: IMG-20250714-WA0001.jpg
14/07/2025, 09:16 - Bob Jones: PTT-20250714-WA0002.opus
14/07/2025, 09:17 - Alice Smith: <Media omitted>
14/07/2025, 09:18 - Bob Jones: document.pdf
`.trim();

const UNICODE_DIRECTIONAL = `
\u200E14/07/2025, 09:15 - Alice Smith: \u200EHello with LRM marks
\u200E14/07/2025, 09:16 - Bob Jones: Works fine
`.trim();

const EMOJI_MESSAGES = `
14/07/2025, 09:15 - Alice Smith: Hello! 😊🎉
14/07/2025, 09:16 - Bob Jones: 🚀🌟💫
`.trim();

const DELETED_MESSAGE = `
14/07/2025, 09:15 - Alice Smith: This message was deleted.
14/07/2025, 09:16 - Bob Jones: You deleted this message.
`.trim();

const DIFFERENT_DASHES = `
14/07/2025, 09:15 – Alice Smith: En dash separator
14/07/2025, 09:16 — Bob Jones: Em dash separator
`.trim();

const YMD_FORMAT = `
2025-07-14, 09:15 - Alice Smith: ISO date format
2025-07-14, 09:16 - Bob Jones: Also ISO
`.trim();

const TWO_DIGIT_YEAR = `
14/07/25, 09:15 - Alice Smith: Two digit year
14/07/25, 09:16 - Bob Jones: Still works
`.trim();

// ─── Date parser tests ────────────────────────────────────────────────────────

describe('Date parsing', () => {
  it('parses DMY format correctly', () => {
    const parts = parseDateParts('14/07/2025', DATE_FORMATS.DMY);
    expect(parts).toEqual({ day: 14, month: 7, year: 2025 });
  });

  it('parses MDY format correctly', () => {
    const parts = parseDateParts('07/14/2025', DATE_FORMATS.MDY);
    expect(parts).toEqual({ day: 14, month: 7, year: 2025 });
  });

  it('parses YMD format correctly', () => {
    const parts = parseDateParts('2025-07-14', DATE_FORMATS.YMD);
    expect(parts).toEqual({ day: 14, month: 7, year: 2025 });
  });

  it('handles 2-digit year', () => {
    const parts = parseDateParts('14/07/25', DATE_FORMATS.DMY);
    expect(parts.year).toBe(2025);
  });

  it('parses 24h time', () => {
    const t = parseTimeParts('14:30');
    expect(t.hours).toBe(14); expect(t.minutes).toBe(30);
  });

  it('parses 12h AM time', () => {
    const t = parseTimeParts('9:15 AM');
    expect(t.hours).toBe(9); expect(t.minutes).toBe(15);
  });

  it('parses 12h PM time', () => {
    const t = parseTimeParts('3:30 PM');
    expect(t.hours).toBe(15); expect(t.minutes).toBe(30);
  });

  it('parses 12:00 PM as noon', () => {
    const t = parseTimeParts('12:00 PM');
    expect(t.hours).toBe(12);
  });

  it('parses 12:00 AM as midnight', () => {
    const t = parseTimeParts('12:00 AM');
    expect(t.hours).toBe(0);
  });
});

describe('Date format inference', () => {
  it('infers DMY when day > 12', () => {
    const format = inferDateFormat(['14/07/2025', '20/03/2025', '25/11/2024']);
    expect(format).toBe(DATE_FORMATS.DMY);
  });

  it('infers MDY when second part > 12', () => {
    const format = inferDateFormat(['07/14/2025', '03/20/2025', '11/25/2024']);
    expect(format).toBe(DATE_FORMATS.MDY);
  });

  it('infers YMD when first part >= 1900', () => {
    const format = inferDateFormat(['2025-07-14', '2025-03-20', '2024-11-25']);
    expect(format).toBe(DATE_FORMATS.YMD);
  });

  it('returns null for truly ambiguous dates', () => {
    const format = inferDateFormat(['01/02/2025', '03/04/2025', '05/06/2025']);
    // All parts ≤ 12, so ambiguous
    expect(format).toBeNull();
  });
});

// ─── Parser tests ─────────────────────────────────────────────────────────────

describe('Chat parser — standard DMY format', () => {
  it('parses basic messages', () => {
    const { messages } = parseChatText(STANDARD_DMY, DATE_FORMATS.DMY);
    expect(messages.length).toBe(3);
    expect(messages[0].sender).toBe('Alice Smith');
    expect(messages[0].text).toBe('Hello there!');
    expect(messages[1].sender).toBe('Bob Jones');
  });

  it('extracts correct participants', () => {
    const { participants } = parseChatText(STANDARD_DMY, DATE_FORMATS.DMY);
    expect(participants).toContain('Alice Smith');
    expect(participants).toContain('Bob Jones');
    expect(participants.length).toBe(2);
  });

  it('parses timestamps', () => {
    const { messages } = parseChatText(STANDARD_DMY, DATE_FORMATS.DMY);
    expect(messages[0].timestamp).toBeInstanceOf(Date);
    expect(messages[0].timestamp.getFullYear()).toBe(2025);
    expect(messages[0].timestamp.getMonth()).toBe(6); // July = 6 (0-indexed)
    expect(messages[0].timestamp.getDate()).toBe(14);
  });
});

describe('Chat parser — MDY format', () => {
  it('parses MDY dates correctly', () => {
    const { messages } = parseChatText(STANDARD_MDY, DATE_FORMATS.MDY);
    expect(messages.length).toBeGreaterThan(0);
    expect(messages[0].timestamp.getMonth()).toBe(6); // July
    expect(messages[0].timestamp.getDate()).toBe(14);
  });
});

describe('Chat parser — bracket format', () => {
  it('parses bracket-style exports', () => {
    const { messages } = parseChatText(BRACKET_FORMAT, DATE_FORMATS.DMY);
    expect(messages.length).toBe(2);
    expect(messages[0].sender).toBe('Alice Smith');
    expect(messages[0].text).toBe('Bracket format test');
  });
});

describe('Chat parser — 12-hour time', () => {
  it('parses AM/PM correctly', () => {
    const { messages } = parseChatText(TWELVE_HOUR, DATE_FORMATS.DMY);
    expect(messages.length).toBe(2);
    expect(messages[0].timestamp.getHours()).toBe(9);
    expect(messages[1].timestamp.getHours()).toBe(21);
  });
});

describe('Chat parser — multiline messages', () => {
  it('joins continuation lines into one message', () => {
    const { messages } = parseChatText(MULTILINE, DATE_FORMATS.DMY);
    expect(messages.length).toBe(2);
    expect(messages[0].text).toContain('First line');
    expect(messages[0].text).toContain('Second line of same message');
    expect(messages[0].text).toContain('Third line too');
  });
});

describe('Chat parser — colons in message text', () => {
  it('does not split on colons inside message text', () => {
    const { messages } = parseChatText(COLON_IN_MESSAGE, DATE_FORMATS.DMY);
    expect(messages.length).toBe(2);
    expect(messages[0].text).toBe('The time is: 3:30 PM today');
    expect(messages[1].text).toBe('Meeting at 10:00 AM');
  });
});

describe('Chat parser — group messages', () => {
  it('detects all participants in group chat', () => {
    const { participants } = parseChatText(GROUP_CHAT, DATE_FORMATS.DMY);
    expect(participants).toContain('Alice Smith');
    expect(participants).toContain('Bob Jones');
    expect(participants).toContain('Carol White');
    expect(participants.length).toBe(3);
  });
});

describe('Chat parser — system messages', () => {
  it('flags system messages correctly', () => {
    const { messages } = parseChatText(SYSTEM_MESSAGES, DATE_FORMATS.DMY);
    const systemMsg = messages.find(m => m.isSystem);
    expect(systemMsg).toBeDefined();
    expect(systemMsg.sender).toBeNull();
  });

  it('detects missed call as system-like', () => {
    const { messages } = parseChatText(SYSTEM_MESSAGES, DATE_FORMATS.DMY);
    // "missed voice call" should parse as a message or system message
    const callMsg = messages.find(m => m.text && m.text.includes('missed'));
    expect(callMsg).toBeDefined();
  });
});

describe('Chat parser — media messages', () => {
  it('detects image filename references', () => {
    const { messages } = parseChatText(MEDIA_MESSAGES, DATE_FORMATS.DMY);
    const imgMsg = messages.find(m => m.mediaFileName && m.mediaFileName.endsWith('.jpg'));
    expect(imgMsg).toBeDefined();
    expect(imgMsg.type).toBe(MESSAGE_TYPES.IMAGE);
  });

  it('detects voice note filename references', () => {
    const { messages } = parseChatText(MEDIA_MESSAGES, DATE_FORMATS.DMY);
    const voiceMsg = messages.find(m => m.mediaFileName && m.mediaFileName.endsWith('.opus'));
    expect(voiceMsg).toBeDefined();
    expect(voiceMsg.type).toBe(MESSAGE_TYPES.VOICE_NOTE);
  });

  it('marks media-omitted messages correctly', () => {
    const { messages } = parseChatText(MEDIA_MESSAGES, DATE_FORMATS.DMY);
    const omitted = messages.find(m => m.type === MESSAGE_TYPES.MEDIA_OMITTED);
    expect(omitted).toBeDefined();
  });

  it('detects document attachments', () => {
    const { messages } = parseChatText(MEDIA_MESSAGES, DATE_FORMATS.DMY);
    const docMsg = messages.find(m => m.type === MESSAGE_TYPES.DOCUMENT);
    expect(docMsg).toBeDefined();
  });
});

describe('Chat parser — Unicode directional characters', () => {
  it('strips LRM marks and parses correctly', () => {
    const { messages } = parseChatText(UNICODE_DIRECTIONAL, DATE_FORMATS.DMY);
    expect(messages.length).toBe(2);
    expect(messages[0].sender).toBe('Alice Smith');
  });
});

describe('Chat parser — emoji', () => {
  it('preserves emoji in message text', () => {
    const { messages } = parseChatText(EMOJI_MESSAGES, DATE_FORMATS.DMY);
    expect(messages[0].text).toContain('😊');
    expect(messages[1].text).toContain('🚀');
  });
});

describe('Chat parser — deleted messages', () => {
  it('detects deleted message notices', () => {
    const { messages } = parseChatText(DELETED_MESSAGE, DATE_FORMATS.DMY);
    const deleted = messages.filter(m => m.type === MESSAGE_TYPES.DELETED);
    expect(deleted.length).toBeGreaterThan(0);
  });
});

describe('Chat parser — different dash characters', () => {
  it('handles en dash separators', () => {
    const { messages } = parseChatText(DIFFERENT_DASHES, DATE_FORMATS.DMY);
    expect(messages.length).toBe(2);
    expect(messages[0].sender).toBe('Alice Smith');
  });
});

describe('Chat parser — YMD format', () => {
  it('parses ISO-style dates', () => {
    const { messages } = parseChatText(YMD_FORMAT, DATE_FORMATS.YMD);
    expect(messages.length).toBe(2);
    expect(messages[0].timestamp.getFullYear()).toBe(2025);
    expect(messages[0].timestamp.getDate()).toBe(14);
  });
});

describe('Chat parser — empty input', () => {
  it('returns empty messages for empty string', () => {
    const { messages } = parseChatText('', DATE_FORMATS.DMY);
    expect(messages.length).toBe(0);
  });

  it('handles whitespace-only input', () => {
    const { messages } = parseChatText('   \n\n   ', DATE_FORMATS.DMY);
    expect(messages.length).toBe(0);
  });
});

// ─── Identity tests ───────────────────────────────────────────────────────────

describe('Identity application', () => {
  it('marks selected sender as outgoing', () => {
    const { messages } = parseChatText(STANDARD_DMY, DATE_FORMATS.DMY);
    const withIdentity = applyIdentity(messages, 'Alice Smith');
    const aliceMsgs = withIdentity.filter(m => m.sender === 'Alice Smith');
    expect(aliceMsgs.every(m => m.isOutgoing)).toBe(true);
  });

  it('marks other senders as incoming', () => {
    const { messages } = parseChatText(STANDARD_DMY, DATE_FORMATS.DMY);
    const withIdentity = applyIdentity(messages, 'Alice Smith');
    const bobMsgs = withIdentity.filter(m => m.sender === 'Bob Jones');
    expect(bobMsgs.every(m => !m.isOutgoing)).toBe(true);
  });
});

// ─── Media reference tests ────────────────────────────────────────────────────

describe('Media reference detection', () => {
  it('detects WhatsApp image filenames', () => {
    expect(detectMediaReference('IMG-20250714-WA0001.jpg')).toBe('IMG-20250714-WA0001.jpg');
  });

  it('detects WhatsApp voice note filenames', () => {
    expect(detectMediaReference('PTT-20250714-WA0002.opus')).toBe('PTT-20250714-WA0002.opus');
  });

  it('detects video filenames', () => {
    expect(detectMediaReference('VID-20250714-WA0003.mp4')).toBe('VID-20250714-WA0003.mp4');
  });

  it('returns null for plain text', () => {
    expect(detectMediaReference('Hello, how are you?')).toBeNull();
  });

  it('returns null for empty/null input', () => {
    expect(detectMediaReference('')).toBeNull();
    expect(detectMediaReference(null)).toBeNull();
  });

  it('detects attached: filename pattern', () => {
    const result = detectMediaReference('attached: document.pdf');
    expect(result).toBe('document.pdf');
  });
});

// ─── Filename normalization tests ─────────────────────────────────────────────

describe('Filename normalization', () => {
  it('lowercases filenames', () => {
    expect(normalizeFileName('IMG-20250714-WA0001.JPG')).toBe('img-20250714-wa0001.jpg');
  });

  it('decodes URL-encoded filenames', () => {
    expect(normalizeFileName('hello%20world.jpg')).toBe('hello world.jpg');
  });

  it('strips directional Unicode characters', () => {
    expect(normalizeFileName('\u200Ephoto.jpg')).toBe('photo.jpg');
  });

  it('trims whitespace', () => {
    expect(normalizeFileName('  photo.jpg  ')).toBe('photo.jpg');
  });
});

// ─── New tests: <attached: filename> format (Part 3, 4, 14) ──────────────────

describe('Media reference detection — <attached: filename> format', () => {
  it('detects <attached: photo.jpg>', () => {
    const result = detectMediaReference('<attached: 00000011-PHOTO-2026-07-14-11-15-12.jpg>');
    expect(result).toBe('00000011-PHOTO-2026-07-14-11-15-12.jpg');
  });

  it('detects <attached: video.mp4>', () => {
    const result = detectMediaReference('<attached: 00000013-VIDEO-2026-07-14-16-21-32.mp4>');
    expect(result).toBe('00000013-VIDEO-2026-07-14-16-21-32.mp4');
  });

  it('detects <attached: sticker.webp>', () => {
    const result = detectMediaReference('<attached: 00000016-STICKER-2026-07-14-16-22-16.webp>');
    expect(result).toBe('00000016-STICKER-2026-07-14-16-22-16.webp');
  });

  it('handles uppercase <Attached: filename>', () => {
    const result = detectMediaReference('<Attached: file.jpg>');
    expect(result).toBe('file.jpg');
  });

  it('handles no angle brackets: attached: filename', () => {
    const result = detectMediaReference('attached: file.jpg');
    expect(result).toBe('file.jpg');
  });

  it('returns null for plain text message', () => {
    expect(detectMediaReference('Hello, how are you?')).toBeNull();
  });

  it('does not include angle brackets in the returned filename', () => {
    const result = detectMediaReference('<attached: test.jpg>');
    expect(result).not.toContain('<');
    expect(result).not.toContain('>');
  });
});

describe('Chat parser — bracket format with <attached:> on next line', () => {
  const BRACKET_WITH_ATTACHED = [
    '[14/07/2026, 11:15:12 AM] Nadia Sb Mei Mei:',
    '<attached: 00000011-PHOTO-2026-07-14-11-15-12.jpg>',
    '[14/07/2026, 4:21:32 PM] Nadia Sb Mei Mei:',
    '<attached: 00000013-VIDEO-2026-07-14-16-21-32.mp4>',
    '[14/07/2026, 4:22:16 PM] Nadia Sb Mei Mei:',
    '<attached: 00000016-STICKER-2026-07-14-16-22-16.webp>',
    '[14/07/2026, 4:30:00 PM] Alex Kim: Normal text message',
  ].join('\n');

  it('produces one message per media item, not two', () => {
    const { messages } = parseChatText(BRACKET_WITH_ATTACHED, DATE_FORMATS.DMY);
    // 3 media + 1 text = 4 messages (no empty duplicates)
    expect(messages.length).toBe(4);
  });

  it('correctly identifies photo type', () => {
    const { messages } = parseChatText(BRACKET_WITH_ATTACHED, DATE_FORMATS.DMY);
    const photoMsg = messages.find(m => m.mediaFileName?.endsWith('.jpg'));
    expect(photoMsg).toBeDefined();
    expect(photoMsg.type).toBe(MESSAGE_TYPES.IMAGE);
    expect(photoMsg.text.trim()).toBe('');
  });

  it('correctly identifies video type', () => {
    const { messages } = parseChatText(BRACKET_WITH_ATTACHED, DATE_FORMATS.DMY);
    const videoMsg = messages.find(m => m.mediaFileName?.endsWith('.mp4'));
    expect(videoMsg).toBeDefined();
    expect(videoMsg.type).toBe(MESSAGE_TYPES.VIDEO);
  });

  it('correctly identifies sticker type', () => {
    const { messages } = parseChatText(BRACKET_WITH_ATTACHED, DATE_FORMATS.DMY);
    const stickerMsg = messages.find(m => m.mediaFileName?.endsWith('.webp'));
    expect(stickerMsg).toBeDefined();
    expect(stickerMsg.type).toBe(MESSAGE_TYPES.STICKER);
  });

  it('does not show raw <attached: ...> text in message text', () => {
    const { messages } = parseChatText(BRACKET_WITH_ATTACHED, DATE_FORMATS.DMY);
    for (const msg of messages) {
      expect(msg.text || '').not.toMatch(/<attached:/i);
    }
  });

  it('does not create empty messages with no content', () => {
    const { messages } = parseChatText(BRACKET_WITH_ATTACHED, DATE_FORMATS.DMY);
    for (const msg of messages) {
      const hasContent = !!(msg.mediaFileName || (msg.text && msg.text.trim().length > 0) || msg.isSystem);
      expect(hasContent).toBe(true);
    }
  });

  it('preserves sender correctly', () => {
    const { messages } = parseChatText(BRACKET_WITH_ATTACHED, DATE_FORMATS.DMY);
    const photoMsg = messages.find(m => m.mediaFileName?.endsWith('.jpg'));
    expect(photoMsg.sender).toBe('Nadia Sb Mei Mei');
  });

  it('preserves timestamps on media messages', () => {
    const { messages } = parseChatText(BRACKET_WITH_ATTACHED, DATE_FORMATS.DMY);
    const photoMsg = messages.find(m => m.mediaFileName?.endsWith('.jpg'));
    expect(photoMsg.timestamp).toBeInstanceOf(Date);
    expect(photoMsg.timestamp.getHours()).toBe(11);
  });
});

describe('Chat parser — bracket format with <attached:> on same line', () => {
  const SAME_LINE = [
    '[14/07/2026, 11:15:12 AM] Nadia Sb Mei Mei: <attached: 00000011-PHOTO-2026-07-14-11-15-12.jpg>',
    '[14/07/2026, 11:20:00 AM] Alex Kim: Hello',
  ].join('\n');

  it('detects media on same line', () => {
    const { messages } = parseChatText(SAME_LINE, DATE_FORMATS.DMY);
    const mediaMsg = messages.find(m => m.mediaFileName);
    expect(mediaMsg).toBeDefined();
    expect(mediaMsg.mediaFileName).toBe('00000011-PHOTO-2026-07-14-11-15-12.jpg');
  });

  it('does not show raw attachment marker as text', () => {
    const { messages } = parseChatText(SAME_LINE, DATE_FORMATS.DMY);
    for (const msg of messages) {
      expect(msg.text || '').not.toMatch(/<attached:/i);
    }
  });
});

describe('Filename normalization — path stripping', () => {
  it('strips folder paths from filenames', () => {
    expect(normalizeFileName('media/00000011-PHOTO-2026-07-14.jpg')).toBe('00000011-photo-2026-07-14.jpg');
  });

  it('strips nested paths', () => {
    expect(normalizeFileName('folder/sub/file.jpg')).toBe('file.jpg');
  });

  it('handles relative paths with ./', () => {
    expect(normalizeFileName('./file.jpg')).toBe('file.jpg');
  });

  it('normalizes case correctly', () => {
    expect(normalizeFileName('00000011-PHOTO-2026-07-14.JPG')).toBe('00000011-photo-2026-07-14.jpg');
  });

  it('handles empty input', () => {
    expect(normalizeFileName('')).toBe('');
    expect(normalizeFileName(null)).toBe('');
  });
});

describe('Chat parser — 12h time with seconds in bracket format', () => {
  const BRACKET_12H = [
    '[14/07/2026, 11:15:12 AM] Alice: Morning',
    '[14/07/2026, 4:21:32 PM] Bob: Afternoon',
    '[14/07/2026, 12:00:00 PM] Carol: Noon',
    '[14/07/2026, 12:00:00 AM] Dave: Midnight',
  ].join('\n');

  it('parses AM time with seconds', () => {
    const { messages } = parseChatText(BRACKET_12H, DATE_FORMATS.DMY);
    expect(messages[0].timestamp.getHours()).toBe(11);
    expect(messages[0].timestamp.getMinutes()).toBe(15);
  });

  it('parses PM time with seconds', () => {
    const { messages } = parseChatText(BRACKET_12H, DATE_FORMATS.DMY);
    expect(messages[1].timestamp.getHours()).toBe(16);
    expect(messages[1].timestamp.getMinutes()).toBe(21);
  });

  it('parses 12:00 PM as noon', () => {
    const { messages } = parseChatText(BRACKET_12H, DATE_FORMATS.DMY);
    expect(messages[2].timestamp.getHours()).toBe(12);
  });

  it('parses 12:00 AM as midnight', () => {
    const { messages } = parseChatText(BRACKET_12H, DATE_FORMATS.DMY);
    expect(messages[3].timestamp.getHours()).toBe(0);
  });
});
