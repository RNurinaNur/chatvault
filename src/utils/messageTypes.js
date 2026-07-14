// Message type constants
export const MESSAGE_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
  VOICE_NOTE: 'voice_note',
  DOCUMENT: 'document',
  STICKER: 'sticker',
  GIF: 'gif',
  CONTACT: 'contact',
  LOCATION: 'location',
  SYSTEM: 'system',
  DELETED: 'deleted',
  MISSED_CALL: 'missed_call',
  MEDIA_OMITTED: 'media_omitted',
};

// File extension to type mapping
export const EXTENSION_TO_TYPE = {
  // Images
  jpg: MESSAGE_TYPES.IMAGE,
  jpeg: MESSAGE_TYPES.IMAGE,
  png: MESSAGE_TYPES.IMAGE,
  heic: MESSAGE_TYPES.IMAGE,
  heif: MESSAGE_TYPES.IMAGE,
  // Videos
  mp4: MESSAGE_TYPES.VIDEO,
  mov: MESSAGE_TYPES.VIDEO,
  avi: MESSAGE_TYPES.VIDEO,
  mkv: MESSAGE_TYPES.VIDEO,
  '3gp': MESSAGE_TYPES.VIDEO,
  // Audio
  opus: MESSAGE_TYPES.VOICE_NOTE,
  ogg: MESSAGE_TYPES.VOICE_NOTE,
  m4a: MESSAGE_TYPES.AUDIO,
  mp3: MESSAGE_TYPES.AUDIO,
  wav: MESSAGE_TYPES.AUDIO,
  aac: MESSAGE_TYPES.AUDIO,
  // Documents
  pdf: MESSAGE_TYPES.DOCUMENT,
  doc: MESSAGE_TYPES.DOCUMENT,
  docx: MESSAGE_TYPES.DOCUMENT,
  xls: MESSAGE_TYPES.DOCUMENT,
  xlsx: MESSAGE_TYPES.DOCUMENT,
  ppt: MESSAGE_TYPES.DOCUMENT,
  pptx: MESSAGE_TYPES.DOCUMENT,
  txt: MESSAGE_TYPES.DOCUMENT,
  zip: MESSAGE_TYPES.DOCUMENT,
  // Stickers/GIFs
  webp: MESSAGE_TYPES.STICKER,
  gif: MESSAGE_TYPES.GIF,
  // Contact
  vcf: MESSAGE_TYPES.CONTACT,
};

// MIME type mapping
export const EXTENSION_TO_MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
  heif: 'image/heif',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  avi: 'video/avi',
  mkv: 'video/x-matroska',
  '3gp': 'video/3gpp',
  opus: 'audio/opus',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  aac: 'audio/aac',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  vcf: 'text/vcard',
};

export function getMimeType(filename) {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return EXTENSION_TO_MIME[ext] || 'application/octet-stream';
}

export function getMessageTypeFromFilename(filename) {
  if (!filename) return MESSAGE_TYPES.TEXT;
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return EXTENSION_TO_TYPE[ext] || MESSAGE_TYPES.DOCUMENT;
}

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
