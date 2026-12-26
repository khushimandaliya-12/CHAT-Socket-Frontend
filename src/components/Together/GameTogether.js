import { useEffect, useState } from 'react';
import { GAMES } from '../../utils/games';
import GameGrid from './GameGrid';
import GameHands from './GameHands';

function statusText({ winner, turn, cells, hands }, { me, peerName, joined }) {
  if (winner === 'draw') return "It's a draw 🤝";
  if (winner) return winner === me ? 'You won! 🎉' : `${peerName} won`;
  if (!joined) return `The game starts when ${peerName} joins`;
  if (cells) return turn === me ? 'Your turn' : `${peerName}'s turn`;
  return hands[me] ? `Waiting for ${peerName}...` : 'Choose one';
}

// 🎮 Ramat pasand karo -> ramo -> "Play again". Banne ma thi koi pan ramat badli shake.
function GameTogether({ game, me, peerName, joined, disabled, onStart, onMove }) {
  const [choosing, setChoosing] = useState(false);
  useEffect(() => setChoosing(false), [game.round]); // koi e navo dav sharu karyo

  if (!game.type || choosing) {
    return (
      <div className="together-body game">
        <p className="game-status">Choose a game</p>
        <div className="game-picker">
          {Object.entries(GAMES)
            .filter(([type]) => type !== game.type)
            .map(([type, { icon, title, hint }]) => (
              <button key={type} type="button" onClick={() => onStart(type)} disabled={disabled}>
                <span aria-hidden="true">{icon}</span>
                <span>
                  <b>{title}</b>
                  <small>{hint}</small>
                </span>
              </button>
            ))}
        </div>
        {choosing && (
          <div className="game-actions">
            <button type="button" className="game-change" onClick={() => setChoosing(false)}>
              Back to {GAMES[game.type].title}
            </button>
          </div>
        )}
      </div>
    );
  }

  const peerId = game.players.find((id) => id !== me);
  const color = (id) => `p${game.players.indexOf(id)}`;
  const locked = disabled || !joined;

  return (
    <div className="together-body game">
      <div className="game-score">
        <span>
          <i className={color(me)} />
          <em>You</em>
        </span>
        <strong>
          {game.scores[me]} : {game.scores[peerId]}
        </strong>
        <span>
          <i className={color(peerId)} />
          <em>{peerName}</em>
        </span>
      </div>
      <p className="game-status" role="status">
        {statusText(game, { me, peerName, joined })}
      </p>
      {game.cells ? (
        <GameGrid game={game} me={me} disabled={locked} onMove={onMove} />
      ) : (
        <GameHands game={game} me={me} peerId={peerId} peerName={peerName} disabled={locked} onMove={onMove} />
      )}
      <div className="game-actions">
        {game.winner && (
          <button type="button" className="btn-primary" onClick={() => onStart(game.type)} disabled={disabled}>
            Play again
          </button>
        )}
        <button type="button" className="game-change" onClick={() => setChoosing(true)}>
          Change game
        </button>
      </div>
    </div>
  );
}

export default GameTogether;
