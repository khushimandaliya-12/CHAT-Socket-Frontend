import useBackClose from '../../hooks/useBackClose';
import { TOGETHER_KINDS } from '../../utils/together';
import SharedBoard from './SharedBoard';
import WatchTogether from './WatchTogether';

// Aakhi screen: upar naam + sthiti, niche saheli board ke video
function TogetherScreen({ t, me, peerName, onSendDrawing, onNotice }) {
  const { session, connected } = t;
  const { icon, title } = TOGETHER_KINDS[session.kind];
  const isDraw = session.kind === 'draw';

  const close = () => {
    const warning = `Close for you and ${peerName}? The drawing will be lost unless you send it to the chat.`;
    if (isDraw && session.joined && !window.confirm(warning)) return;
    t.leave();
  };
  useBackClose(true, close);

  let status = { text: `${peerName} is here`, className: 'live' };
  if (!connected) status = { text: 'Reconnecting...', className: 'waiting' };
  else if (!session.joined) status = { text: `Waiting for ${peerName} to join...`, className: 'waiting' };
  else if (session.peerAway) status = { text: `${peerName} is reconnecting...`, className: 'waiting' };

  return (
    <section className="together-screen" role="dialog" aria-label={title}>
      <header className="together-head">
        <div>
          <b>
            {icon} {title}
          </b>
          <small className={status.className} role="status">
            {status.text}
          </small>
        </div>
        <button type="button" onClick={close} aria-label="Close" title="Close">
          ✕
        </button>
      </header>
      {isDraw ? (
        <SharedBoard
          key={session.syncedAt} // server nu taju chitra aave to board navethi
          board={session.board}
          me={me}
          peerName={peerName}
          disabled={!connected}
          onSend={onSendDrawing}
          onNotice={onNotice}
          onFull={() => {
            onNotice('The board is full. Clear it to keep drawing');
            t.resync();
          }}
        />
      ) : (
        <WatchTogether video={session.video} me={me} disabled={!connected} onNotice={onNotice} />
      )}
    </section>
  );
}

export default TogetherScreen;
