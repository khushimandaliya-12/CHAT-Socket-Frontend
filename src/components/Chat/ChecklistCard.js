import { useState } from 'react';

// Message ni andar shared checklist: koi pan member tick kare (kone karyu e naam dekhay) ane navu item umere.
//   checklist = { id, title, items: [{ id, text, added_by, done_by, done_at }] }
function ChecklistCard({ checklist, me, nameOf, onToggle, onAdd }) {
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const doneCount = checklist.items.filter((i) => i.done_by).length;
  const total = checklist.items.length;
  const name = (id) => (id === me.id ? 'You' : nameOf(id));

  const add = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAdd(text.trim());
    setText('');
  };

  return (
    <div className="checklist-card">
      <div className="checklist-head">
        <b>{checklist.title}</b>
        <small>
          {doneCount}/{total} done
        </small>
      </div>
      <span className="poll-bar">
        <span style={{ width: `${total ? (doneCount / total) * 100 : 0}%` }} />
      </span>

      <ul className="checklist-items">
        {checklist.items.map((i) => (
          <li key={i.id}>
            <label className={'checklist-item' + (i.done_by ? ' done' : '')}>
              <input type="checkbox" checked={Boolean(i.done_by)} onChange={(e) => onToggle(i, e.target.checked)} />
              <span className="checklist-text">
                <span className="checklist-label">{i.text}</span>
                {i.done_by && <small>✓ {name(i.done_by)}</small>}
              </span>
            </label>
          </li>
        ))}
      </ul>

      {adding ? (
        <form className="checklist-add" onSubmit={add}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={200}
            placeholder="New item"
            autoFocus
            onKeyDown={(e) => e.key === 'Escape' && setAdding(false)}
          />
          <button type="submit" disabled={!text.trim()}>
            Add
          </button>
        </form>
      ) : (
        <button type="button" className="poll-voters-btn" onClick={() => setAdding(true)}>
          + Add item
        </button>
      )}
    </div>
  );
}

export default ChecklistCard;
