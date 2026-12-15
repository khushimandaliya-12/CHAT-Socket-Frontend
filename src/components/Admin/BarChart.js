import { useState } from 'react';

const W = 560;
const H = 200;
const PAD = { top: 24, right: 8, bottom: 28, left: 8 };
const GAP = 10; // bar vachche jagya

// Ek series no nano bar chart (chhella 7 divas na message).
// Ek j rang (brand), legend nahi, patla bar (upar 4px gol), hover par tooltip, aaj na bar par j number.
// Screen reader mate niche chhupi table.  data = [{ day: 'YYYY-MM-DD', count }]
function BarChart({ data }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const barW = plotW / data.length - GAP;
  const label = (day, opts) => new Date(`${day}T00:00:00`).toLocaleDateString([], opts);
  const last = data.length - 1;

  return (
    <figure className="bar-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Messages per day, last 7 days">
        {/* baseline */}
        <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} className="bar-axis" />
        {data.map((d, i) => {
          const h = (d.count / max) * plotH;
          const x = PAD.left + i * (plotW / data.length) + GAP / 2;
          const y = H - PAD.bottom - h;
          const r = Math.min(4, h); // upar 4px gol, niche saidho (baseline par)
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              {/* hover mate bar thi motu khetra */}
              <rect x={x - GAP / 2} y={PAD.top} width={barW + GAP} height={plotH} fill="transparent" />
              {h > 0 && (
                <path
                  className={'bar' + (hover === i ? ' on' : '')}
                  d={`M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${y + h} Z`}
                />
              )}
              {(i === last || hover === i) && (
                <text x={x + barW / 2} y={y - 6} className="bar-value" textAnchor="middle">
                  {d.count}
                </text>
              )}
              <text x={x + barW / 2} y={H - 8} className="bar-label" textAnchor="middle">
                {i === last ? 'Today' : label(d.day, { weekday: 'short' })}
              </text>
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="bar-tip" style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}>
          <b>{data[hover].count} messages</b>
          <small>{label(data[hover].day, { weekday: 'long', day: 'numeric', month: 'short' })}</small>
        </div>
      )}
      <table className="sr-only">
        <caption>Messages per day</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <th>{d.day}</th>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export default BarChart;
