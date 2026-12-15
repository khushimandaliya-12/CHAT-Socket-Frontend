import { useEffect, useState } from 'react';

const ANSWERS = [
  { key: 'going', label: 'Going', icon: '✅' },
  { key: 'maybe', label: 'Maybe', icon: '🤔' },
  { key: 'no', label: "Can't", icon: '❌' },
];

// "2 days left" / "in 3 h 20 min" / "Happening now" / "Ended"
function countdown(startsAt, now) {
  const ms = new Date(startsAt).getTime() - now;
  if (ms <= -3 * 3600 * 1000) return { text: 'Ended', past: true };
  if (ms <= 0) return { text: 'Happening now 🎉', past: false };
  const min = Math.ceil(ms / 60000);
  if (min < 60) return { text: `in ${min} min` };
  const h = Math.floor(min / 60);
  if (h < 24) return { text: `in ${h} h ${min % 60 ? `${min % 60} min` : ''}`.trim() };
  const d = Math.round(h / 24);
  return { text: `${d} ${d === 1 ? 'day' : 'days'} left` };
}

// Ek minute e ek vaar "atyare" taju (countdown chalto rahe)
function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

// Message ni andar plan: tarikh, samay, jagya, countdown, ane Going / Maybe / Can't (kone shu kahyu).
//   event = { id, title, location, starts_at, rsvps: [{ user_id, status }] }
function EventCard({ event, me, nameOf, onRsvp }) {
  const now = useNow();
  const [showWho, setShowWho] = useState(false);
  const start = new Date(event.starts_at);
  const left = countdown(event.starts_at, now);
  const mine = event.rsvps.find((r) => r.user_id === me.id)?.status || null;
  const people = (status) => event.rsvps.filter((r) => r.status === status).map((r) => (r.user_id === me.id ? 'You' : nameOf(r.user_id)));

  return (
    <div className={'event-card' + (left.past ? ' past' : '')}>
      <div className="event-top">
        <div className="event-date" aria-hidden="true">
          <small>{start.toLocaleDateString([], { month: 'short' })}</small>
          <b>{start.getDate()}</b>
        </div>
        <div className="event-info">
          <b className="event-title">{event.title}</b>
          <small>
            🕒 {start.toLocaleDateString([], { weekday: 'short' })},{' '}
            {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </small>
          {event.location && <small>📍 {event.location}</small>}
        </div>
      </div>
      <span className="event-countdown">{left.text}</span>

      <div className="event-answers" role="group" aria-label="Your answer">
        {ANSWERS.map((a) => (
          <button
            key={a.key}
            type="button"
            className={mine === a.key ? 'on' : ''}
            disabled={left.past}
            onClick={() => onRsvp(mine === a.key ? null : a.key)} // e j fari dabavo = javab pacho
            aria-pressed={mine === a.key}
          >
            {a.icon} {a.label} <span>{people(a.key).length}</span>
          </button>
        ))}
      </div>

      {event.rsvps.length > 0 && (
        <button type="button" className="poll-voters-btn" onClick={() => setShowWho((v) => !v)}>
          {showWho ? 'Hide' : "See who's coming"}
        </button>
      )}
      {showWho && (
        <ul className="poll-voters">
          {ANSWERS.filter((a) => people(a.key).length).map((a) => (
            <li key={a.key}>
              <b>
                {a.icon} {a.label}
              </b>
              <span>{people(a.key).join(', ')}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default EventCard;
