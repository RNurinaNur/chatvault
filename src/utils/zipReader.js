/**
 * zipReader.js
 * Handles ZIP file reading, validation, and security checks.
 * All processing is done locally in the browser — nothing is uploaded.
 */

import JSZip from 'jszip';
import { classifyZipEntries, buildMediaMap, createObjectUrls } from './mediaMatcher.js';

// ─── Security limits ──────────────────────────────────────────────────────────
export const LIMITS = {
  MAX_ZIP_SIZE: 1 * 1024 * 1024 * 1024,       // 1 GB
  MAX_UNCOMPRESSED_SIZE: 3 * 1024 * 1024 * 1024, // 3 GB
  MAX_FILE_COUNT: 20_000,
  MAX_COMPRESSION_RATIO: 100,                  // Flag if any file expands 100×
};

/**
 * Validate a ZIP file for basic security and size constraints.
 * Throws descriptive errors for invalid archives.
 */
export async function validateZip(file) {
  if (!file) throw new Error('No file provided.');

  // Basic size check
  if (file.size > LIMITS.MAX_ZIP_SIZE) {
    throw new Error(
      `Archive is too large (${formatSize(file.size)}). Maximum supported size is ${formatSize(LIMITS.MAX_ZIP_SIZE)}.`
    );
  }

  // Check magic bytes (ZIP signature: PK\x03\x04)
  const header = await readFileHeader(file, 4);
  if (header[0] !== 0x50 || header[1] !== 0x4B) {
    throw new Error('This file does not appear to be a valid ZIP archive.');
  }

  return true;
}

/**
 * Read and parse a ZIP file. Returns zip object + security metadata.
 */
export async function readZipFile(file) {
  await validateZip(file);

  let zip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch (err) {
    const msg = err.message || '';
    if (msg.includes('password') || msg.includes('encrypt')) {
      throw new Error('This archive is password-protected and cannot be opened.');
    }
    throw new Error(`Could not read the archive: ${msg || 'Unknown error.'}`);
  }

  // Security scan
  let totalUncompressed = 0;
  let fileCount = 0;

  const entries = [];
  zip.forEach((relativePath, entry) => {
    if (entry.dir) return;
    fileCount++;

    const compSize = entry._data?.compressedSize || 0;
    const uncompSize = entry._data?.uncompressedSize || 0;

    totalUncompressed += uncompSize;

    // Check per-file compression ratio
    if (compSize > 0 && uncompSize / compSize > LIMITS.MAX_COMPRESSION_RATIO) {
      throw new Error(
        `Suspicious file detected: "${relativePath}" has an unusually high compression ratio. This archive may be a ZIP bomb.`
      );
    }

    entries.push({ path: relativePath, entry });
  });

  if (fileCount > LIMITS.MAX_FILE_COUNT) {
    throw new Error(
      `Archive contains ${fileCount.toLocaleString()} files, which exceeds the limit of ${LIMITS.MAX_FILE_COUNT.toLocaleString()}.`
    );
  }

  if (totalUncompressed > LIMITS.MAX_UNCOMPRESSED_SIZE) {
    throw new Error(
      `Archive would expand to ${formatSize(totalUncompressed)}, which exceeds the ${formatSize(LIMITS.MAX_UNCOMPRESSED_SIZE)} limit.`
    );
  }

  return { zip, fileCount, totalUncompressed };
}

/**
 * Full archive loading pipeline.
 * Returns { textFiles, mediaMap, urlMap, stats }
 */
export async function loadArchive(file, onProgress) {
  onProgress?.({ stage: 'reading', progress: 0 });

  const { zip, fileCount, totalUncompressed } = await readZipFile(file);

  onProgress?.({ stage: 'classifying', progress: 20 });

  const { textFiles, mediaFiles } = classifyZipEntries(zip);

  if (textFiles.length === 0) {
    throw new Error(
      'No chat text file found in this archive. Make sure you exported the chat with the correct settings.'
    );
  }

  onProgress?.({ stage: 'building_media_map', progress: 40 });

  const mediaMap = buildMediaMap(mediaFiles);

  onProgress?.({ stage: 'creating_urls', progress: 60 });

  // Create object URLs for media (lazy — only first few initially)
  const urlMap = await createObjectUrls(mediaMap);

  onProgress?.({ stage: 'done', progress: 100 });

  return {
    textFiles,
    mediaMap,
    urlMap,
    stats: {
      fileCount,
      totalUncompressed,
      zipSize: file.size,
      mediaCount: Object.keys(mediaFiles).length,
    },
  };
}

/**
 * Read the text content of a ZIP entry.
 */
export async function readTextEntry(entry) {
  try {
    return await entry.async('string');
  } catch (err) {
    throw new Error(`Could not read chat file: ${err.message}`);
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function readFileHeader(file, bytes) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(new Uint8Array(e.target.result));
    reader.onerror = reject;
    reader.readAsArrayBuffer(file.slice(0, bytes));
  });
}

function formatSize(bytes) {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }
  return `${size.toFixed(1)} ${units[unit]}`;
}
