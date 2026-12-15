import { useEffect, useState } from 'react';
import { STATUS_PRESETS, STATUS_DURATIONS, activeStatus, durationMinutes } from '../../utils/status';

const DEFAULT_REPLY = "I'm busy right now, I'll reply later 🙏";

// "Set status" popup: emoji + lakhan, ketli vaar rahe, ane busy hoy tyare jate javab (auto-reply)
function StatusModal({ profile, onSave, onClear, onClose }) {
  const current = activeStatus(profile);
  const [emoji, setEmoji] = useState(current?.emoji || '');
  const [text, setText] = useState(current?.text || '');
  const [duration, setDuration] = useState('60');
  const [replyOn, setReplyOn] = useState(Boolean(current && profile.auto_reply));
  const [reply, setReply] = useState(profile?.auto_reply || DEFAULT_REPLY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const run = async (action) => {
    setSaving(true);
    const err = await action();
    setSaving(false);
    if (err) setError(err);
    else onClose();
  };

  const submit = (e) => {
    e.preventDefault();
    if (!emoji.trim() && !text.trim()) return setError('Pick a status or write one');
    const chosen = STATUS_DURATIONS.find((d) => d.key === duration);
    run(() =>
      onSave({
        emoji: emoji.trim(),
        text: text.trim(),
        minutes: durationMinutes(chosen.minutes),
        auto_reply: replyOn ? reply.trim() : null,
      }),
    );
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal small" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <b className="modal-title">😊 Set status</b>

        <div className="status-input">
          <input
            className="status-emoji"
            value={emoji}
            onChange={(e) => setEmoji(e.target.value.slice(0, 4))}
            placeholder="😊"
            aria-label="Emoji"
          />
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError('');
            }}
            maxLength={80}
            placeholder="What's happening?"
            autoFocus
          />
        </div>

        <div className="status-presets">
          {STATUS_PRESETS.map((p) => (
            <button
              key={p.text}
              type="button"
              className={emoji === p.emoji && text === p.text ? 'on' : ''}
              onClick={() => {
                setEmoji(p.emoji);
                setText(p.text);
                setError('');
              }}
            >
              {p.emoji} {p.text}
            </button>
          ))}
        </div>

        <div className="field">
          Clear after
          <div className="schedule-quick">
            {STATUS_DURATIONS.map((d) => (
              <button key={d.key} type="button" className={duration === d.key ? 'on' : ''} onClick={() => setDuration(d.key)}>
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <label className="poll-multiple">
          <input type="checkbox" checked={replyOn} onChange={(e) => setReplyOn(e.target.checked)} />
          🤖 Auto-reply when someone messages me
        </label>
        {replyOn && (
          <label className="field">
            <input value={reply} onChange={(e) => setReply(e.target.value)} maxLength={200} placeholder={DEFAULT_REPLY} />
          </label>
        )}
        {error && <small className="form-error">{error}</small>}

        <div className="modal-actions">
          {current && (
            <button type="button" className="btn-danger-ghost" onClick={() => run(onClear)} disabled={saving}>
              Clear status
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default StatusModal;
