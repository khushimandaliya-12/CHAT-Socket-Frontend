import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import { matchesSearch } from '../../utils/contacts';
import Avatar from './Avatar';
import PersonRow from './PersonRow';

const MIN_LETTERS = 2; // aathi ochha akshar par server nava loko nathi aaptu
const TYPING_WAIT_MS = 300;

// Sidebar na search nu parinaam: upar mari chat, niche nava loko (chat request mokalva)
function SearchResults({ query, chats, contacts, onOpenChat, onConnected }) {
  const term = query.trim();
  const [people, setPeople] = useState(null); // null = shodhay che
  const [error, setError] = useState('');

  const search = useCallback(
    async (isCurrent = () => true) => {
      const found = { people: [], error: '' };
      try {
        if (term.length >= MIN_LETTERS) found.people = await apiFetch(`/contacts/search?q=${encodeURIComponent(term)}`);
      } catch (err) {
        found.error = err.message;
      }
      if (!isCurrent()) return; // vachche biju lakhyu
      setPeople(found.people);
      setError(found.error);
    },
    [term],
  );

  // Lakhvanu atke pachhi shodho; request badlay (Requested / Cancel) to pan taju karo
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => search(() => current), TYPING_WAIT_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search, contacts.requests]);

  const myChats = chats.filter((c) => matchesSearch(c, term));

  return (
    <div className="search-results">
      {myChats.length > 0 && <h4 className="search-title">Chats</h4>}
      {myChats.map((c) => (
        <button type="button" key={c.key} className="person-row" onClick={() => onOpenChat(c)}>
          <Avatar name={c.name} url={c.avatar_url} group={c.type === 'group'} />
          <span className="person-info">
            <span className="user-name">{c.name}</span>
            <small className="user-handle">{c.type === 'group' ? 'Group' : `@${c.username}`}</small>
          </span>
        </button>
      ))}

      {people?.length > 0 && <h4 className="search-title">People</h4>}
      {people?.map((p) => (
        <PersonRow
          key={p.id}
          person={p}
          relation={p.relation}
          contacts={contacts}
          onConnected={onConnected}
          onChanged={search}
        />
      ))}

      {error && <p className="hint">{error}</p>}
      {!error && !myChats.length && !people?.length && (
        <p className="hint">
          {people === null ? 'Searching...' : term.length < MIN_LETTERS ? 'Type at least 2 letters' : `No one found for "${term}"`}
        </p>
      )}
    </div>
  );
}

export default SearchResults;
