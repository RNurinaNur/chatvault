/**
 * dateParser.js
 * Robust date/time parsing for WhatsApp chat exports.
 * Handles multiple formats, ambiguous dates, and locale differences.
 */

// Known date format patterns
export const DATE_FORMATS = {
  DMY: 'DMY',   // DD/MM/YYYY
  MDY: 'MDY',   // MM/DD/YYYY
  YMD: 'YMD',   // YYYY-MM-DD
};

/**
 * Parse a date string given a known format
 */
export function parseDateParts(dateStr, format) {
  // Normalize separators
  const normalized = dateStr.replace(/[.\-\/]/g, '/');
  const parts = normalized.split('/').map(p => parseInt(p, 10));

  if (parts.length < 3 || parts.some(isNaN)) return null;

  let day, month, year;

  if (format === DATE_FORMATS.DMY) {
    [day, month, year] = parts;
  } else if (format === DATE_FORMATS.MDY) {
    [month, day, year] = parts;
  } else if (format === DATE_FORMATS.YMD) {
    [year, month, day] = parts;
  } else {
    return null;
  }

  // Fix 2-digit year
  if (year < 100) year += year < 50 ? 2000 : 1900;

  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;

  return { day, month, year };
}

/**
 * Parse time string (12h or 24h, with or without seconds)
 * Supports: "9:15 AM", "14:30", "11:15:12 AM", "16:21:32"
 */
export function parseTimeParts(timeStr) {
  if (!timeStr) return { hours: 0, minutes: 0, seconds: 0 };

  const cleaned = timeStr.trim().toLowerCase();
  const is12h = cleaned.includes('am') || cleaned.includes('pm');
  const isPM = cleaned.includes('pm');

  const timePart = cleaned.replace(/\s*[ap]m\s*/i, '').trim();
  const parts = timePart.split(':');
  let hours = parseInt(parts[0], 10) || 0;
  const minutes = parseInt(parts[1], 10) || 0;
  const seconds = parseInt(parts[2], 10) || 0;

  if (is12h) {
    if (isPM && hours !== 12) hours += 12;
    if (!isPM && hours === 12) hours = 0;
  }

  return { hours, minutes, seconds };
}

/**
 * Build a Date object from parsed parts
 */
export function buildDate(dateParts, timeParts) {
  if (!dateParts) return null;
  const { day, month, year } = dateParts;
  const { hours, minutes, seconds } = timeParts || { hours: 0, minutes: 0, seconds: 0 };
  return new Date(year, month - 1, day, hours, minutes, seconds || 0);
}

/**
 * Try to infer date format from a list of date strings.
 * Returns the most likely format or null if ambiguous.
 */
export function inferDateFormat(dateStrings) {
  // Look for definitive clues
  // If any day-part > 12, can't be month → tells us position of day
  // If any value == 0 or > 31, invalid → discard

  const candidates = {
    [DATE_FORMATS.DMY]: 0,
    [DATE_FORMATS.MDY]: 0,
    [DATE_FORMATS.YMD]: 0,
  };

  let totalVotes = 0;

  for (const dateStr of dateStrings) {
    const normalized = dateStr.replace(/[.\-\/]/g, '/');
    const parts = normalized.split('/').map(p => parseInt(p, 10));
    if (parts.length < 3 || parts.some(isNaN)) continue;

    const [a, b, c] = parts;

    // Detect YMD: first part is clearly a year (>= 1900)
    if (a >= 1900) {
      candidates[DATE_FORMATS.YMD] += 3;
      totalVotes += 3;
      continue;
    }

    // c is a year (>= 1900 or 2-digit)
    // a and b are day/month
    if (a > 12 && b <= 12) {
      // a must be day → DMY
      candidates[DATE_FORMATS.DMY] += 3;
      totalVotes += 3;
    } else if (b > 12 && a <= 12) {
      // b must be day, a is month → MDY
      candidates[DATE_FORMATS.MDY] += 3;
      totalVotes += 3;
    } else if (a <= 12 && b <= 12) {
      // Ambiguous, slight vote for both
      candidates[DATE_FORMATS.DMY] += 1;
      candidates[DATE_FORMATS.MDY] += 1;
      totalVotes += 2;
    }
  }

  if (totalVotes === 0) return null;

  const sorted = Object.entries(candidates).sort((a, b) => b[1] - a[1]);
  const [topFormat, topVotes] = sorted[0];
  const [, secondVotes] = sorted[1] || [null, 0];

  // If YMD wins clearly
  if (topFormat === DATE_FORMATS.YMD && topVotes > secondVotes) {
    return DATE_FORMATS.YMD;
  }

  // If one format is clearly dominant (>60% of votes over the other)
  if (topVotes > secondVotes * 1.5) {
    return topFormat;
  }

  // Ambiguous between DMY and MDY
  return null;
}

/**
 * Format a date for display
 */
export function formatDateDisplay(date) {
  if (!date || isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Format time for display
 */
export function formatTimeDisplay(date) {
  if (!date || isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/**
 * Get YYYY-MM-DD string for grouping
 */
export function getDateKey(date) {
  if (!date || isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Format file size
 */
export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}
