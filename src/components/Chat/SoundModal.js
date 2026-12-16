import { useEffect, useRef, useState } from 'react';
import { chosenSound, kindOf, playSound, SOUND_KINDS } from '../../utils/tones';

// Sound pasand karo: message / voice call / video call.
//   chat hoy to fakt e chat mate (pehlo option "Default" = app nu sound); na hoy to aakhi app mate.
//   onChange({ message_sound: 'pop' | null }) -> server par save
function SoundModal({ chat, app, onChange, onClose }) {
  const stopRef = useRef(null);
  const [playing, setPlaying] = useState(null);

  const stop = () => {
    stopRef.current?.();
    stopRef.current = null;
    setPlaying(null);
  };
  const preview = (field, key) => {
    stop();
    stopRef.current = playSound(field, key);
    setPlaying(field);
  };

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => () => stopRef.current?.(), []); // popup bandh -> awaaj pan bandh

  const nameOf = (field, key) => kindOf(field).tones.find((t) => t.key === key)?.name || 'None';
  const choose = (field, value) => {
    const key = value || null;
    onChange({ [field]: key });
    preview(field, key || chosenSound(field, null, chat ? app : null));
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal small" onMouseDown={(e) => e.stopPropagation()}>
        <b className="modal-title">🎵 Sounds</b>
        <small className="wall-hint">{chat ? `Only for "${chat.name}"` : 'For all chats, unless a chat has its own sound'}</small>
        {SOUND_KINDS.map(({ field, label, tones }) => {
          const value = (chat || app)?.[field] || '';
          return (
            <div className="sound-row" key={field}>
              <label>
                <span>{label}</span>
                <select value={value} onChange={(e) => choose(field, e.target.value)}>
                  <option value="">Default ({nameOf(field, chosenSound(field, null, chat ? app : null))})</option>
                  {tones.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.name}
                    </option>
                  ))}
                  <option value="none">None (silent)</option>
                </select>
              </label>
              <button
                type="button"
                className={playing === field ? 'on' : ''}
                onClick={() => preview(field, chosenSound(field, chat, app))}
                title="Play"
                aria-label={`Play ${label} sound`}
              >
                ▶
              </button>
            </div>
          );
        })}
        <button type="button" className="btn-ghost" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}

export default SoundModal;
