/**
 * mediaMatcher.js
 * Matches media filename references in parsed messages to actual files in the ZIP.
 * Handles case differences, URL encoding, Unicode, and duplicate names.
 */

import { normalizeFileName } from './chatParser.js';
import { getMimeType, getMessageTypeFromFilename } from './messageTypes.js';

/**
 * Build a lookup map from normalized filename → { zipEntry, objectUrl }.
 * Handles duplicates by storing arrays.
 */
export function buildMediaMap(zipFiles) {
  const map = new Map();

  for (const [path, entry] of Object.entries(zipFiles)) {
    // Skip hidden system files
    if (isSystemFile(path)) continue;

    const filename = getBasename(path);
    const key = normalizeFileName(filename);

    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key).push({ path, entry, filename });
  }

  return map;
}

/**
 * Given a media filename reference from a parsed message,
 * find the matching entry in the media map.
 */
export function findMediaEntry(mediaFileName, mediaMap) {
  if (!mediaFileName || !mediaMap) return null;

  const key = normalizeFileName(mediaFileName);
  const entries = mediaMap.get(key);

  if (entries && entries.length > 0) {
    return entries[0]; // Return first match (handle duplicates simply)
  }

  // Try partial match (some exports include folder paths)
  for (const [mapKey, entries] of mediaMap) {
    if (mapKey.endsWith(key) || key.endsWith(mapKey)) {
      return entries[0];
    }
  }

  return null;
}

/**
 * Create browser object URLs for all media entries.
 * Returns a map of path -> objectUrl.
 * Uses uint8array extraction to avoid double-blob conversion issues.
 */
export async function createObjectUrls(mediaMap) {
  const urlMap = new Map();

  for (const [, entries] of mediaMap) {
    for (const entry of entries) {
      try {
        const mimeType = getMimeType(entry.filename);
        // uint8array avoids double-blob conversion that corrupts data in some browsers
        const uint8 = await entry.entry.async('uint8array');
        const blob = new Blob([uint8], { type: mimeType });
        const url = URL.createObjectURL(blob);
        urlMap.set(entry.path, url);
        entry.objectUrl = url;
        entry.mimeType = mimeType;
      } catch {
        // Skip files that can't be extracted
      }
    }
  }

  return urlMap;
}

/**
 * Revoke all object URLs to free browser memory.
 */
export function revokeAllObjectUrls(urlMap) {
  if (!urlMap) return;
  for (const url of urlMap.values()) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore
    }
  }
}

/**
 * Match media files to parsed messages.
 * Returns new message objects with mediaUrl and mimeType filled in.
 */
export function matchMediaToMessages(messages, mediaMap) {
  if (!mediaMap || mediaMap.size === 0) {
    return messages.map(msg =>
      msg.mediaFileName ? { ...msg, mediaNotFound: true } : msg
    );
  }

  return messages.map(msg => {
    if (!msg.mediaFileName) return msg;

    const entry = findMediaEntry(msg.mediaFileName, mediaMap);
    if (!entry || !entry.objectUrl) {
      return { ...msg, mediaUrl: null, mediaNotFound: true };
    }

    return {
      ...msg,
      mediaUrl: entry.objectUrl,
      mimeType: entry.mimeType || getMimeType(msg.mediaFileName),
      mediaNotFound: false,
    };
  });
}

/**
 * Get base filename from a path.
 */
function getBasename(path) {
  return path.split('/').pop() || path;
}

/**
 * Check if a file path should be ignored (macOS system files, etc.).
 */
function isSystemFile(path) {
  const lower = path.toLowerCase();
  const base = getBasename(lower);
  return (
    lower.includes('__macosx') ||
    lower.includes('.ds_store') ||
    lower.includes('thumbs.db') ||
    lower.includes('desktop.ini') ||
    // Hidden files only (starts with dot but not ./ path prefix)
    (base.startsWith('.') && base.length > 1)
  );
}

/**
 * Classify all ZIP file entries into text files and media files.
 */
export function classifyZipEntries(zip) {
  const textFiles = [];
  const mediaFiles = {};
  const chatFileNames = ['_chat.txt', 'whatsapp chat.txt', 'chat.txt'];

  zip.forEach((relativePath, entry) => {
    if (entry.dir) return;
    if (isSystemFile(relativePath)) return;

    const filename = getBasename(relativePath).toLowerCase();
    const ext = filename.split('.').pop() || '';

    if (ext === 'txt') {
      const isChatFile = chatFileNames.some(name => filename === name) ||
        filename.includes('chat') ||
        filename.includes('whatsapp');
      textFiles.push({ path: relativePath, entry, filename, isChatFile });
    } else {
      mediaFiles[relativePath] = entry;
    }
  });

  // Sort: preferred chat files first
  textFiles.sort((a, b) => (b.isChatFile ? 1 : 0) - (a.isChatFile ? 1 : 0));

  return { textFiles, mediaFiles };
}
