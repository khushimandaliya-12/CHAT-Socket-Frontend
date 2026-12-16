import { useState } from 'react';
import Avatar from './Avatar';

// Haju contact na hoy evi vyakti ni ek line: photo, naam ane sambandh pramane na button
//   relation = 'none' | 'sent' | 'received' | 'blocked', contacts = useContacts()
//   onConnected(person) = request sweekarai, have chat thai shake. onChanged() = biju kai badlayu
function PersonRow({ person, relation, contacts, onConnected, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = (action) => async () => {
    setBusy(true);
    setError('');
    try {
      const result = await action();
      if (result === 'contact') onConnected(person);
      else onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const connect = run(() => contacts.connect(person.id));
  const remove = run(() => contacts.removeRequest(person.id));
  const block = run(() => contacts.setBlocked(person.id, true));
  const unblock = run(() => contacts.setBlocked(person.id, false));

  const button = (label, onClick, className = 'btn-ghost') => (
    <button type="button" className={className} disabled={busy} onClick={onClick}>
      {label}
    </button>
  );

  return (
    <div className="person-row">
      <Avatar name={person.name} url={person.avatar_url} />
      <div className="person-info">
        <span className="user-name">{person.name}</span>
        <small className="user-handle">
          @{person.username}
          {relation === 'sent' && ' · Requested'}
        </small>
        {error && <small className="form-error">{error}</small>}
      </div>
      <div className="person-actions">
        {relation === 'none' && button('Request', connect, 'btn-primary')}
        {relation === 'sent' && button('Cancel', remove)}
        {relation === 'blocked' && button('Unblock', unblock)}
        {relation === 'received' && (
          <>
            {button('Accept', connect, 'btn-primary')}
            {button('Delete', remove)}
            {button('Block', () => window.confirm(`Block ${person.name}? They won't be able to contact you.`) && block())}
          </>
        )}
      </div>
    </div>
  );
}

export default PersonRow;
