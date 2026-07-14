import { useRef, useEffect } from 'react';
import { Search, X, ChevronUp, ChevronDown } from 'lucide-react';

export default function SearchPanel({ search }) {
  const { query, totalResults, currentResultIndex, isOpen, search: doSearch, next, prev, clear, close } = search;
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Enter') {
      if (e.shiftKey) prev();
      else next();
    }
  };

  return (
    <div className="search-panel" role="search" aria-label="Search messages">
      <div className="search-input-wrap">
        <Search size={16} className="search-input-icon" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          className="search-input"
          placeholder="Search messages…"
          value={query}
          onChange={(e) => doSearch(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Search messages"
          autoComplete="off"
          spellCheck={false}
        />
      </div>

      {query && (
        <span className="search-count" aria-live="polite" aria-atomic="true">
          {totalResults === 0
            ? 'No results'
            : `${currentResultIndex + 1} / ${totalResults}`}
        </span>
      )}

      <button
        className="btn-ghost"
        onClick={prev}
        disabled={totalResults === 0}
        aria-label="Previous result"
        title="Previous result (Shift+Enter)"
      >
        <ChevronUp size={18} aria-hidden="true" />
      </button>

      <button
        className="btn-ghost"
        onClick={next}
        disabled={totalResults === 0}
        aria-label="Next result"
        title="Next result (Enter)"
      >
        <ChevronDown size={18} aria-hidden="true" />
      </button>

      <button
        className="btn-ghost"
        onClick={close}
        aria-label="Close search"
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
