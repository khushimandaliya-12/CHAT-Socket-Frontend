const MARKS = ['✕', '◯'];

// Khana vali ramat. Tic-tac-toe ma khanu dabavo, Four in a row ma column nu koi pan khanu.
function GameGrid({ game, me, disabled, onMove }) {
  const { type, cells, cols, players, line } = game;
  const drops = type === 'four';
  const myTurn = game.turn === me && !disabled;

  return (
    <div className={`game-grid ${type}`} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {cells.map((owner, i) => {
        const column = i % cols;
        const player = players.indexOf(owner); // khali = -1
        const taken = drops ? cells[column] !== null : owner !== null;
        const place = `Row ${Math.floor(i / cols) + 1}, column ${column + 1}`;
        let who = 'empty';
        if (owner !== null) who = owner === me ? 'you' : 'other player';
        return (
          <button
            key={i}
            type="button"
            className={(player >= 0 ? `p${player}` : '') + (line.includes(i) ? ' win' : '')}
            onClick={() => onMove(drops ? column : i)}
            disabled={!myTurn || taken}
            aria-label={`${place}, ${who}`}
          >
            {!drops && MARKS[player]}
          </button>
        );
      })}
    </div>
  );
}

export default GameGrid;
