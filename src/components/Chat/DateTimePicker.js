import { useRef, useState } from 'react';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const pad = (n) => String(n).padStart(2, '0');
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Ghadiyal par number ni jagya (% ma): angle 0 = upar, ghadiyal ni disha ma
const onFace = (deg, radius = 40) => ({
  left: `${50 + radius * Math.sin((deg * Math.PI) / 180)}%`,
  top: `${50 - radius * Math.cos((deg * Math.PI) / 180)}%`,
});

// Tarikh + samay pasand karo: upar "Mon, 15 Dec" ane "05:59 PM" na button.
//   Tarikh dabavo -> mahina nu calendar.  Samay dabavo -> ghadiyal (pehla kalak, pachhi minute).
//   value / onChange = Date. min = aagal no samay (e pehla na divas bandh).
function DateTimePicker({ value, onChange, min }) {
  const [view, setView] = useState('date'); // 'date' | 'hour' | 'minute'
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  const faceRef = useRef(null);
  const dragging = useRef(false);

  const hours24 = value.getHours();
  const pm = hours24 >= 12;
  const hour12 = hours24 % 12 || 12;
  const minute = value.getMinutes();

  // value no ek bhag badlo (baki jem che em)
  const update = (changes) => {
    const d = new Date(value);
    if ('year' in changes) d.setFullYear(changes.year, changes.month, changes.day);
    if ('hours' in changes) d.setHours(changes.hours);
    if ('minutes' in changes) d.setMinutes(changes.minutes);
    d.setSeconds(0, 0);
    onChange(d);
  };

  // ---------- Calendar ----------
  const minDay = startOfDay(min);
  const today = startOfDay(new Date());
  const firstDay = month.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const canGoBack = new Date(month.getFullYear(), month.getMonth(), 0) >= minDay; // aagla mahina no chhello divas
  const shiftMonth = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  // ---------- Ghadiyal ----------
  // Click / kheñchva ni jagya -> angle (0-360, upar thi ghadiyal ni disha ma)
  const angleAt = (e) => {
    const r = faceRef.current.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    return ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
  };
  const pickFromFace = (e) => {
    const deg = angleAt(e);
    if (view === 'hour') {
      const h = Math.round(deg / 30) % 12; // 0 = 12 vagya
      update({ hours: h + (pm ? 12 : 0) });
    } else {
      update({ minutes: Math.round(deg / 6) % 60 });
    }
  };
  const onFaceDown = (e) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    pickFromFace(e);
  };
  const onFaceMove = (e) => dragging.current && pickFromFace(e);
  const onFaceUp = () => {
    dragging.current = false;
    if (view === 'hour') setView('minute'); // kalak pachhi jate minute
  };
  const setPm = (next) => next !== pm && update({ hours: (hours24 + 12) % 24 });

  const handDeg = view === 'hour' ? (hour12 % 12) * 30 : minute * 6;
  const faceNumbers =
    view === 'hour'
      ? Array.from({ length: 12 }, (_, i) => ({ label: i + 1, deg: (i + 1) * 30, on: hour12 === i + 1 }))
      : Array.from({ length: 12 }, (_, i) => ({ label: pad(i * 5), deg: i * 30, on: minute === i * 5 }));

  return (
    <div className="dtp">
      <div className="dtp-head">
        <button type="button" className={'dtp-chip' + (view === 'date' ? ' on' : '')} onClick={() => setView('date')}>
          📅 {value.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}
        </button>
        <button type="button" className={'dtp-chip' + (view !== 'date' ? ' on' : '')} onClick={() => setView('hour')}>
          🕒 {pad(hour12)}:{pad(minute)} {pm ? 'PM' : 'AM'}
        </button>
      </div>

      {view === 'date' ? (
        <div className="dtp-cal">
          <div className="dtp-cal-nav">
            <button type="button" onClick={() => shiftMonth(-1)} disabled={!canGoBack} aria-label="Previous month">
              ‹
            </button>
            <b>{month.toLocaleDateString([], { month: 'long', year: 'numeric' })}</b>
            <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month">
              ›
            </button>
          </div>
          <div className="dtp-grid">
            {WEEKDAYS.map((w, i) => (
              <small key={i}>{w}</small>
            ))}
            {cells.map((day, i) => {
              if (!day) return <span key={i} />;
              const date = new Date(month.getFullYear(), month.getMonth(), day);
              const selected = startOfDay(value).getTime() === date.getTime();
              return (
                <button
                  key={i}
                  type="button"
                  className={'dtp-day' + (selected ? ' on' : '') + (date.getTime() === today.getTime() ? ' today' : '')}
                  disabled={date < minDay}
                  onClick={() => {
                    update({ year: date.getFullYear(), month: date.getMonth(), day });
                    setView('hour'); // tarikh pachhi jate samay
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="dtp-time">
          <div className="dtp-time-top">
            <button type="button" className={view === 'hour' ? 'on' : ''} onClick={() => setView('hour')}>
              {pad(hour12)}
            </button>
            <span>:</span>
            <button type="button" className={view === 'minute' ? 'on' : ''} onClick={() => setView('minute')}>
              {pad(minute)}
            </button>
            <div className="dtp-ampm">
              <button type="button" className={!pm ? 'on' : ''} onClick={() => setPm(false)}>
                AM
              </button>
              <button type="button" className={pm ? 'on' : ''} onClick={() => setPm(true)}>
                PM
              </button>
            </div>
          </div>

          <div
            ref={faceRef}
            className="dtp-face"
            onPointerDown={onFaceDown}
            onPointerMove={onFaceMove}
            onPointerUp={onFaceUp}
            role="presentation"
          >
            <span className="dtp-hand" style={{ transform: `rotate(${handDeg}deg)` }}>
              <span className="dtp-hand-tip" />
            </span>
            <span className="dtp-center" />
            {faceNumbers.map((n) => (
              <span key={n.label} className={'dtp-num' + (n.on ? ' on' : '')} style={onFace(n.deg)}>
                {n.label}
              </span>
            ))}
          </div>
          <small className="dtp-hint">{view === 'hour' ? 'Pick the hour' : 'Pick the minute (drag for exact)'}</small>
        </div>
      )}
    </div>
  );
}

export default DateTimePicker;
