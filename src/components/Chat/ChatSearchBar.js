import { useEffect, useRef } from 'react';
import { SearchIcon } from './Icons';

// Chat ni andar shodho: "3 / 7" ane ↑ ↓ thi aagal-paachhal. Enter = aagal, Shift+Enter = paachhal, Esc = bandh
function ChatSearchBar({ query, onQuery, count, index, onPrev, onNext, onClose }) {
  const inputRef = useRef(null);
  useEffect(() => inputRef.current?.focus(), []);

  const onKey = (e) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) onPrev();
      else onNext();
    }
  };

  return (
    <div className="chat-search">
      <SearchIcon />
      <input
        ref={inputRef}
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        onKeyDown={onKey}
        placeholder="Search this chat..."
      />
      <small className="chat-search-count">
        {query.trim() ? (count ? `${index + 1} / ${count}` : 'No results') : ''}
      </small>
      <button type="button" onClick={onPrev} disabled={!count} title="Previous (Shift+Enter)">
        ↑
      </button>
      <button type="button" onClick={onNext} disabled={!count} title="Next (Enter)">
        ↓
      </button>
      <button type="button" onClick={onClose} title="Close (Esc)">
        ✕
      </button>
    </div>
  );
}

export default ChatSearchBar;
