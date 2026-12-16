import { useEffect, useRef, useState } from 'react';
import useBackClose from '../../hooks/useBackClose';
import { apiFetch } from '../../services/api';
import { fileUrl } from '../../utils/file';
import { notoCode } from '../../utils/media';
import AnimatedEmoji from './AnimatedEmoji';
import StickerMaker from './StickerMaker';

// Sticker tab: "Mara sticker" (photo mathi banavela) + taiyar halta-chalta sticker pack.
// Click -> turant mokalay. Pack na sticker sthir dekhay, mouse lavo etle chale (halku rahe).
const PACKS = [
  { key: 'faces', label: 'Faces', list: '😀 😂 🤣 😊 😍 🥰 😘 😜 🤪 😎 🥳 🤩 🤗 🤔 🙄 😴 😭 😡 🤯 😱 🥺 😇 🤭 🫠' },
  { key: 'love', label: 'Love & Party', list: '❤️ 💕 💖 💘 💔 🔥 ✨ 💯 🎉 🎊 🎂 🎁 🌹 💐 🥂 🍾' },
  { key: 'hands', label: 'Hands', list: '👍 👎 👏 🙏 🙌 👋 🤝 💪 ✌️ 🤞 👌 🫶' },
  { key: 'animals', label: 'Animals', list: '🐶 🐱 🐼 🦊 🐸 🐵 🙈 🦄 🐧 🐢 🦋 🐝 🐙 🦁 🐷 🐣' },
  { key: 'fun', label: 'Fun', list: '👻 💀 🤖 👽 💩 🤡 🌈 ⚡ 🌟 🎵 🚀 🎈' },
].map((p) => ({ ...p, list: p.list.split(' ') }));

function StickerPanel({ onSend }) {
  const [mine, setMine] = useState([]);
  const [error, setError] = useState('');
  const [making, setMaking] = useState(null); // pasand karelo photo (File) -> sticker banavvanu popup
  const fileRef = useRef(null);
  useBackClose(making, () => setMaking(null));

  useEffect(() => {
    apiFetch('/stickers')
      .then(setMine)
      .catch((err) => setError(err.message));
  }, []);

  const remove = async (s) => {
    if (!window.confirm('Delete this sticker?')) return;
    try {
      await apiFetch(`/stickers/${s.id}`, { method: 'DELETE' });
      setMine((old) => old.filter((x) => x.id !== s.id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="sticker-panel">
      <div className="sticker-body">
        <section>
          <h4>My stickers</h4>
          <div className="sticker-grid">
            <button type="button" className="sticker-add" onClick={() => fileRef.current.click()} title="Make a sticker from a photo">
              <span>＋</span>
              <small>Create</small>
            </button>
            {mine.map((s) => (
              <div key={s.id} className="sticker-cell">
                <button type="button" className="sticker-btn" onClick={() => onSend({ kind: 'sticker', url: s.file_url })}>
                  <img src={fileUrl(s.file_url)} alt="My sticker" loading="lazy" />
                </button>
                <button type="button" className="sticker-del" onClick={() => remove(s)} title="Delete sticker">
                  ✕
                </button>
              </div>
            ))}
          </div>
          {error && <p className="form-error">{error}</p>}
        </section>

        {PACKS.map((p) => (
          <section key={p.key}>
            <h4>{p.label}</h4>
            <div className="sticker-grid">
              {p.list.map((e) => (
                <button
                  key={e}
                  type="button"
                  className="sticker-btn"
                  onClick={() => onSend({ kind: 'sticker', url: `noto:${notoCode(e)}` })}
                  title={e}
                >
                  <AnimatedEmoji emoji={e} still />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <input
        type="file"
        ref={fileRef}
        accept="image/*"
        hidden
        onChange={(e) => {
          if (e.target.files[0]) setMaking(e.target.files[0]);
          e.target.value = '';
        }}
      />
      {making && (
        <StickerMaker
          file={making}
          onClose={() => setMaking(null)}
          onSaved={(s) => {
            setMine((old) => [s, ...old]);
            setMaking(null);
          }}
        />
      )}
    </div>
  );
}

export default StickerPanel;
