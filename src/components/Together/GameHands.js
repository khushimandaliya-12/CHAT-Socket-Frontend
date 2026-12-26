import { HANDS } from '../../utils/games';

// Rock paper scissors: samne vala no hath banne pasand kare pachhi j dekhay (server pehla mokalto j nathi)
function GameHands({ game, me, peerId, peerName, disabled, onMove }) {
  const { hands, picked, winner } = game;
  const mine = hands[me];

  return (
    <>
      <div className="game-hands">
        <figure>
          <span>{HANDS[mine]?.icon || '❔'}</span>
          <figcaption>You</figcaption>
        </figure>
        <figure>
          <span>{HANDS[hands[peerId]]?.icon || (picked.includes(peerId) ? '🔒' : '❔')}</span>
          <figcaption>{peerName}</figcaption>
        </figure>
      </div>
      {!winner && (
        <div className="game-choices">
          {Object.entries(HANDS).map(([key, { icon, label }]) => (
            <button
              key={key}
              type="button"
              className={mine === key ? 'on' : ''}
              onClick={() => onMove(key)}
              disabled={disabled || Boolean(mine)}
              aria-pressed={mine === key}
            >
              <span aria-hidden="true">{icon}</span>
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export default GameHands;
