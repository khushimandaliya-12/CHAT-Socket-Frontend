import { useState } from 'react';

// Message ni andar poll: prashn, dar option par click = vote, bar ma ketla taka, ane kone vote aapyo.
//   poll = { id, question, multiple, options: [{ id, text, voters: [userId] }] }
//   onVote(optionIds) - maro AAKHO navo vote (juno badlay). [] = vote pacho lo.
function PollCard({ poll, me, nameOf, onVote }) {
  const [showVoters, setShowVoters] = useState(false);
  const myVotes = poll.options.filter((o) => o.voters.includes(me.id)).map((o) => o.id);
  const voters = new Set(poll.options.flatMap((o) => o.voters)); // ketla loko e vote aapyo
  const maxVotes = Math.max(...poll.options.map((o) => o.voters.length), 1);
  const name = (id) => (id === me.id ? 'You' : nameOf(id));

  const toggle = (optionId) => {
    const mine = myVotes.includes(optionId);
    if (poll.multiple) onVote(mine ? myVotes.filter((id) => id !== optionId) : [...myVotes, optionId]);
    else onVote(mine ? [] : [optionId]); // e j option fari dabavo = vote pacho
  };

  return (
    <div className="poll-card">
      <b className="poll-question">{poll.question}</b>
      <small className="poll-kind">{poll.multiple ? 'Select one or more' : 'Select one'}</small>

      <div className="poll-options">
        {poll.options.map((o) => {
          const mine = myVotes.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              className={'poll-option' + (mine ? ' mine' : '')}
              onClick={() => toggle(o.id)}
              aria-pressed={mine}
              title={o.voters.map(name).join(', ') || 'No votes yet'}
            >
              <span className={'poll-check' + (poll.multiple ? ' square' : '')} aria-hidden="true" />
              <span className="poll-option-body">
                <span className="poll-option-top">
                  <span className="poll-option-text">{o.text}</span>
                  <span className="poll-count">{o.voters.length}</span>
                </span>
                <span className="poll-bar">
                  <span style={{ width: `${(o.voters.length / maxVotes) * 100}%` }} />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <button type="button" className="poll-voters-btn" onClick={() => setShowVoters((v) => !v)} disabled={!voters.size}>
        {voters.size ? `${voters.size} ${voters.size === 1 ? 'vote' : 'votes'} · ${showVoters ? 'Hide' : 'View'} votes` : 'No votes yet'}
      </button>
      {showVoters && (
        <ul className="poll-voters">
          {poll.options
            .filter((o) => o.voters.length)
            .map((o) => (
              <li key={o.id}>
                <b>{o.text}</b>
                <span>{o.voters.map(name).join(', ')}</span>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}

export default PollCard;
