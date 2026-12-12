import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../../services/api';

// GIF tab: upar search, niche 2 column ma GIF. Click -> turant mokalay.
// Backend /gifs (GIPHY) thi aave, key server par j rahe.
const QUICK = ['Happy', 'LOL', 'Love', 'Dance', 'Yes', 'No', 'Thank you', 'Wow', 'Sad', 'Hug'];

function GifPanel({ onSend }) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [next, setNext] = useState(0); // null = vadhu nathi
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const reqId = useRef(0);

  const load = async (q, offset) => {
    const id = ++reqId.current; // juno javab moddo aave to avganvo
    setLoading(true);
    setError('');
    try {
      const path = q
        ? `/gifs/search?q=${encodeURIComponent(q)}&offset=${offset}`
        : `/gifs/trending?offset=${offset}`;
      const data = await apiFetch(path);
      if (id !== reqId.current) return;
      setItems((old) => (offset ? [...old, ...data.items] : data.items));
      setNext(data.next_offset);
    } catch (err) {
      if (id === reqId.current) setError(err.message);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  };

  // Lakhvanu bandh karya pachhi thodi var raah joi ne shodho
  useEffect(() => {
    const t = setTimeout(() => load(query.trim(), 0), query ? 350 : 0);
    return () => clearTimeout(t);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  const onScroll = (e) => {
    const el = e.currentTarget;
    if (!loading && next !== null && el.scrollTop + el.clientHeight > el.scrollHeight - 200) load(query.trim(), next);
  };

  return (
    <div className="gif-panel">
      <input
        className="emoji-search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search GIFs"
        autoFocus
      />
      {!query && (
        <div className="gif-quick">
          {QUICK.map((q) => (
            <button key={q} type="button" onClick={() => setQuery(q)}>
              {q}
            </button>
          ))}
        </div>
      )}
      <div className="gif-body" onScroll={onScroll}>
        {error ? (
          <p className="emoji-empty">{error}</p>
        ) : (
          <div className="gif-grid">
            {items.map((g) => (
              <button
                key={g.id}
                type="button"
                className="gif-item"
                style={{ aspectRatio: g.w && g.h ? `${g.w} / ${g.h}` : '1' }}
                onClick={() => onSend({ kind: 'gif', url: g.url, w: g.w, h: g.h })}
                title={g.title}
              >
                <img src={g.preview} alt={g.title} loading="lazy" />
              </button>
            ))}
          </div>
        )}
        {loading && <div className="gif-loading"><span className="spinner dark" /></div>}
        {!loading && !error && !items.length && <p className="emoji-empty">No GIFs found</p>}
      </div>
      <div className="giphy-credit">Powered by GIPHY</div>
    </div>
  );
}

export default GifPanel;
