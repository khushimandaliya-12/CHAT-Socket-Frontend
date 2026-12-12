import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_EMOJIS, CATEGORIES } from './emojiData';
import AnimatedEmoji from './AnimatedEmoji';
import GifPanel from './GifPanel';
import StickerPanel from './StickerPanel';

const RECENT_KEY = 'recent_emojis'; // chhella vaparela emoji browser ma yaad rahe
const RECENT_MAX = 20;

const loadRecent = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
  } catch {
    return [];
  }
};

// Emoji box: upar 3 tab (Emoji / GIF / Stickers). Emoji ma: search, category pramane emoji,
// mouse lavo e emoji halto-chalto moto dekhay, niche category tab.
// Bahar click karo ke Esc dabavo to bandh.
function EmojiPicker({ onPick, onSendMedia, onClose }) {
  const [tab, setTab] = useState('emoji'); // emoji | gif | sticker
  const [hovered, setHovered] = useState(null); // mouse niche no emoji (preview mate)
  const ref = useRef(null);
  const bodyRef = useRef(null);
  const sectionRefs = useRef({});
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState(loadRecent);
  const [active, setActive] = useState(recent.length ? 'recent' : CATEGORIES[0].key);

  useEffect(() => {
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) onClose();
    };
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const pick = (emoji) => {
    onPick(emoji);
    const next = [emoji, ...recent.filter((x) => x !== emoji)].slice(0, RECENT_MAX);
    setRecent(next);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  };

  // Search: "hasvu", "love", "chai"...
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return [...new Set(ALL_EMOJIS.filter((x) => x.words.includes(q)).map((x) => x.e))];
  }, [query]);

  const sections = [
    ...(recent.length ? [{ key: 'recent', label: 'Recent', icon: '🕘', list: recent }] : []),
    ...CATEGORIES.map((c) => ({ ...c, list: c.emojis.map((x) => x.e) })),
  ];

  // Tab par click -> e category sudhi scroll
  const jump = (key) => {
    setQuery('');
    setActive(key);
    requestAnimationFrame(() => {
      const el = sectionRefs.current[key];
      if (el && bodyRef.current) bodyRef.current.scrollTop = el.offsetTop; // offsetTop emoji-body thi mapay (position: relative)
    });
  };

  // Scroll karo tem niche no tab pan badlay
  const onScroll = () => {
    const top = bodyRef.current.scrollTop + 8;
    let current = sections[0]?.key;
    for (const s of sections) {
      const el = sectionRefs.current[s.key];
      if (el && el.offsetTop <= top) current = s.key;
    }
    setActive(current);
  };

  const grid = (list) => (
    <div className="emoji-grid">
      {list.map((e) => (
        <button key={e} type="button" onClick={() => pick(e)} onMouseEnter={() => setHovered(e)} title={e}>
          {e}
        </button>
      ))}
    </div>
  );

  // GIF / sticker pasand -> mokli ne box bandh
  const sendMedia = (media) => {
    onSendMedia?.(media);
    onClose();
  };
  const hoveredName = hovered && (ALL_EMOJIS.find((x) => x.e === hovered)?.words.split(' ')[0] || '');

  const tabs = (
    <div className="picker-tabs">
      {[
        ['emoji', '😊 Emoji'],
        ['gif', 'GIF'],
        ['sticker', '✨ Stickers'],
      ].map(([k, label]) => (
        <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
          {label}
        </button>
      ))}
    </div>
  );

  if (tab !== 'emoji') {
    return (
      <div className="emoji-picker wide" ref={ref}>
        {tabs}
        {tab === 'gif' ? <GifPanel onSend={sendMedia} /> : <StickerPanel onSend={sendMedia} />}
      </div>
    );
  }

  return (
    <div className="emoji-picker" ref={ref}>
      {tabs}
      <input
        className="emoji-search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search emoji (smile, love, tea...)"
        autoFocus
      />

      <div className="emoji-body" ref={bodyRef} onScroll={results ? undefined : onScroll}>
        {results ? (
          results.length ? (
            grid(results)
          ) : (
            <p className="emoji-empty">No emoji found</p>
          )
        ) : (
          sections.map((s) => (
            <section key={s.key} ref={(el) => (sectionRefs.current[s.key] = el)}>
              <h4>{s.label}</h4>
              {grid(s.list)}
            </section>
          ))
        )}
      </div>

      <div className="emoji-preview">
        {hovered ? (
          <>
            <AnimatedEmoji key={hovered} emoji={hovered} />
            <span>{hoveredName}</span>
          </>
        ) : (
          <small>Hover an emoji to see it move ✨</small>
        )}
      </div>

      <div className="emoji-tabs">
        {sections.map((s) => (
          <button
            key={s.key}
            type="button"
            className={active === s.key && !results ? 'active' : ''}
            onClick={() => jump(s.key)}
            title={s.label}
          >
            {s.icon}
          </button>
        ))}
      </div>
    </div>
  );
}

export default EmojiPicker;
