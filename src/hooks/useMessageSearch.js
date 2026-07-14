/**
 * useMessageSearch.js
 * Provides text search over parsed messages.
 */

import { useState, useCallback, useMemo } from 'react';
import { escapeRegex } from '../utils/formatters.js';

export function useMessageSearch(messages) {
  const [query, setQuery] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  const results = useMemo(() => {
    if (!query.trim() || !messages?.length) return [];

    try {
      const regex = new RegExp(escapeRegex(query.trim()), 'i');
      return messages
        .map((msg, idx) => ({ msg, idx }))
        .filter(({ msg }) => {
          if (msg.isSystem) return false;
          if (msg.text && regex.test(msg.text)) return true;
          if (msg.sender && regex.test(msg.sender)) return true;
          if (msg.mediaFileName && regex.test(msg.mediaFileName)) return true;
          return false;
        })
        .map(({ idx }) => idx);
    } catch {
      return [];
    }
  }, [query, messages]);

  const currentResultIndex = Math.min(currentIndex, Math.max(0, results.length - 1));
  const currentMessageIndex = results[currentResultIndex] ?? null;

  const search = useCallback((q) => {
    setQuery(q);
    setCurrentIndex(0);
  }, []);

  const next = useCallback(() => {
    if (results.length === 0) return;
    setCurrentIndex(i => (i + 1) % results.length);
  }, [results.length]);

  const prev = useCallback(() => {
    if (results.length === 0) return;
    setCurrentIndex(i => (i - 1 + results.length) % results.length);
  }, [results.length]);

  const clear = useCallback(() => {
    setQuery('');
    setCurrentIndex(0);
  }, []);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => {
    setIsOpen(false);
    clear();
  }, [clear]);

  return {
    query,
    results,
    currentResultIndex,
    currentMessageIndex,
    totalResults: results.length,
    isOpen,
    search,
    next,
    prev,
    clear,
    open,
    close,
  };
}
