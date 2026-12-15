import { useEffect, useState } from 'react';

// Backend (utils/polls.js) jetla j
const MAX_OPTIONS = 12;
const MAX_QUESTION = 300;
const MAX_OPTION_TEXT = 100;

// Navo group poll: prashn, 2-12 option, ane "ek thi vadhu javab" chalu/bandh
function PollModal({ onCreate, onClose }) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [multiple, setMultiple] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const setOption = (i, value) => {
    setError('');
    setOptions((old) => {
      const next = old.map((o, j) => (j === i ? value : o));
      // Chhello option bharay etle navo khali option jate umeray
      if (i === next.length - 1 && value.trim() && next.length < MAX_OPTIONS) next.push('');
      return next;
    });
  };
  const removeOption = (i) => setOptions((old) => (old.length > 2 ? old.filter((_, j) => j !== i) : old));

  const filled = options.map((o) => o.trim()).filter(Boolean);
  const unique = new Set(filled.map((o) => o.toLowerCase()));
  const canCreate = question.trim() && filled.length >= 2 && unique.size === filled.length && !saving;

  const submit = async (e) => {
    e.preventDefault();
    if (unique.size !== filled.length) return setError('Options must be different');
    if (!canCreate) return;
    setSaving(true);
    const err = await onCreate({
      question: question.trim(),
      options: filled,
      multiple,
    });
    setSaving(false);
    if (err) setError(err);
    else onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <b className="modal-title">📊 Create poll</b>
        <label className="field">
          Question
          <input
            value={question}
            onChange={(e) => {
              setQuestion(e.target.value);
              setError('');
            }}
            maxLength={MAX_QUESTION}
            placeholder="Ask something..."
            autoFocus
          />
        </label>

        <div className="field">
          Options
          <div className="poll-edit-options">
            {options.map((o, i) => (
              <div key={i} className="poll-edit-row">
                <input
                  value={o}
                  onChange={(e) => setOption(i, e.target.value)}
                  maxLength={MAX_OPTION_TEXT}
                  placeholder={`Option ${i + 1}`}
                />
                {options.length > 2 && (
                  <button type="button" className="poll-edit-remove" onClick={() => removeOption(i)} title="Remove">
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <label className="poll-multiple">
          <input type="checkbox" checked={multiple} onChange={(e) => setMultiple(e.target.checked)} />
          Allow multiple answers
        </label>
        {error && <small className="form-error">{error}</small>}

        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={!canCreate}>
            {saving ? 'Sending...' : 'Send poll'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PollModal;
