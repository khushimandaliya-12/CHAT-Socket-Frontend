import { useEffect, useRef, useState } from 'react';
import Avatar from './Avatar';
import { HangUpIcon, MicIcon, MicOffIcon, PhoneIcon, VideoIcon, VideoOffIcon } from './Icons';

function MediaEl({ stream, kind = 'video', ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream || null;
  }, [stream]);
  return kind === 'audio' ? <audio ref={ref} autoPlay /> : <video ref={ref} autoPlay playsInline {...props} />;
}

const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const PEER_STATUS = { connecting: 'connecting...', reconnecting: 'reconnecting...', failed: "can't connect" };

// Ek vyakti no dabbo (tile): video hoy to video, nahi to avatar
function Tile({ name, avatarUrl, stream, status, video, mine, muted, cameraOff }) {
  const showVideo = video && stream && !(mine && cameraOff);
  return (
    <div className={'gc-tile' + (mine ? ' mine' : '')}>
      {showVideo ? (
        <MediaEl stream={stream} muted={mine} className={mine ? 'mirror' : ''} />
      ) : (
        <div className="gc-avatar">
          <Avatar name={name} url={avatarUrl} size="xl" />
        </div>
      )}
      {/* voice call ma bija no awaaj */}
      {!mine && !video && stream && <MediaEl stream={stream} kind="audio" />}
      <span className="gc-name">
        {mine ? 'You' : name}
        {mine && muted && ' 🔇'}
        {PEER_STATUS[status] && ` · ${PEER_STATUS[status]}`}
      </span>
    </div>
  );
}

// Group call ni aakhi screen
function GroupCallScreen({ g, me, users }) {
  const { gcall, peers, localStream, muted, cameraOff } = g;
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!gcall?.startedAt) return setSeconds(0);
    const tick = () => setSeconds(Math.floor((Date.now() - gcall.startedAt) / 1000));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [gcall?.startedAt]);

  if (!gcall) return null;
  const isVideo = gcall.type === 'video';
  const avatarOf = (id) => users.find((u) => u.id === Number(id))?.avatar_url;

  // ----- Ring vage che: Join / Decline -----
  if (gcall.status === 'ringing') {
    return (
      <div className="call-screen ringing audio" role="dialog" aria-label="Group call">
        <div className="call-info">
          <div className="call-avatar">
            <span className="ring r1" />
            <span className="ring r2" />
            <Avatar name={gcall.groupName} group size="xl" />
          </div>
          <h2>{gcall.groupName}</h2>
          <p>
            {gcall.callerName} started a group {isVideo ? 'video' : 'voice'} call
          </p>
        </div>
        <div className="call-controls">
          <button type="button" className="call-btn decline" onClick={g.declineRing} title="Decline">
            <HangUpIcon />
            <small>Decline</small>
          </button>
          <button
            type="button"
            className="call-btn accept"
            onClick={() => g.joinCall(gcall.groupId, gcall.type, gcall.groupName)}
            title="Join"
          >
            {isVideo ? <VideoIcon /> : <PhoneIcon />}
            <small>Join</small>
          </button>
        </div>
      </div>
    );
  }

  // ----- Andar: grid ma badha -----
  const others = Object.entries(peers);
  const count = others.length + 1;
  let headStatus = 'Waiting for others to join...';
  if (gcall.status === 'joining') headStatus = 'Joining...';
  else if (gcall.startedAt) headStatus = clock(seconds);
  else if (count > 1) headStatus = 'Connecting...';
  return (
    <div className="call-screen group-call" role="dialog" aria-label="Group call">
      <div className="gc-head">
        <b>{gcall.groupName}</b>
        <small>
          {count} in call · {headStatus}
        </small>
      </div>

      <div className={`gc-grid n${Math.min(count, 6)}`}>
        <Tile name={me.name} avatarUrl={avatarOf(me.id)} stream={localStream} video={isVideo} mine muted={muted} cameraOff={cameraOff} />
        {others.map(([id, p]) => (
          <Tile key={id} name={p.name} avatarUrl={avatarOf(id)} stream={p.stream} status={p.status} video={isVideo} />
        ))}
      </div>

      <div className="call-controls">
        <button type="button" className={'call-btn' + (muted ? ' on' : '')} onClick={g.toggleMute} title={muted ? 'Unmute' : 'Mute'}>
          {muted ? <MicOffIcon /> : <MicIcon />}
          <small>{muted ? 'Unmute' : 'Mute'}</small>
        </button>
        {isVideo && (
          <button type="button" className={'call-btn' + (cameraOff ? ' on' : '')} onClick={g.toggleCamera} title="Camera">
            {cameraOff ? <VideoOffIcon /> : <VideoIcon />}
            <small>{cameraOff ? 'Camera on' : 'Camera off'}</small>
          </button>
        )}
        <button type="button" className="call-btn decline" onClick={g.leaveCall} title="Leave call">
          <HangUpIcon />
          <small>Leave</small>
        </button>
      </div>
    </div>
  );
}

export default GroupCallScreen;
