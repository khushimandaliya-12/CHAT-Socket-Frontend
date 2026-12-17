import { useEffect, useState } from 'react';
import useBackClose from '../../hooks/useBackClose';
import Avatar from './Avatar';
import CallWindow from './CallWindow';
import FlipCameraButton from './FlipCameraButton';
import MediaEl from './MediaEl';
import { HangUpIcon, MicIcon, MicOffIcon, PhoneIcon, VideoIcon, VideoOffIcon } from './Icons';

const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const PEER_STATUS = { connecting: 'connecting...', reconnecting: 'reconnecting...', failed: "can't connect" };

// Ek vyakti no dabbo (tile): video hoy to video, nahi to avatar
function Tile({ name, avatarUrl, stream, status, video, mine, mirror, lead, muted, cameraOff }) {
  const showVideo = video && stream && !(mine && cameraOff);
  return (
    <div className={'gc-tile' + (mine ? ' mine' : '') + (lead ? ' lead' : '')}>
      {showVideo ? (
        <MediaEl stream={stream} muted={mine} className={mirror ? 'mirror' : ''} />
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
function GroupCallScreen({ g, me, users, nameOf, messages, onReply }) {
  const { gcall, peers, localStream, muted, cameraOff } = g;
  const [seconds, setSeconds] = useState(0);
  const [mini, setMini] = useState(false);

  // Navo call hamesha moti screen ma khule
  useEffect(() => {
    if (!gcall) setMini(false);
  }, [gcall]);
  useBackClose(gcall?.status === 'ringing', () => {}); // aavto call: Join / Decline j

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
            {nameOf(gcall.callerId, gcall.callerName)} started a group {isVideo ? 'video' : 'voice'} call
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
  // Nani screen ma ek j jan dekhay: pehlo jenu video aave che, koi na hoy to hu
  const leadId = others.find(([, p]) => p.stream)?.[0];
  let headStatus = 'Waiting for others to join...';
  if (gcall.status === 'joining') headStatus = 'Joining...';
  else if (gcall.startedAt) headStatus = clock(seconds);
  else if (count > 1) headStatus = 'Connecting...';
  return (
    <CallWindow
      className={`group-call ${gcall.type}`}
      label="Group call"
      canHide={isVideo && others.length > 0}
      mini={mini}
      onMiniChange={setMini}
      messages={messages}
      onReply={onReply}
      chatWith={{ chat: { type: 'group', id: gcall.groupId }, replyTo: gcall.groupName }}
    >
      <div className="gc-head">
        <b>{gcall.groupName}</b>
        <small>
          {count} in call · {headStatus}
        </small>
      </div>

      <div className={`gc-grid n${Math.min(count, 6)}`}>
        <Tile name={me.name} avatarUrl={avatarOf(me.id)} stream={localStream} video={isVideo} mine mirror={g.camera.facing === 'user'} lead={!leadId} muted={muted} cameraOff={cameraOff} />
        {others.map(([id, p]) => (
          <Tile key={id} name={nameOf(Number(id), p.name)} avatarUrl={avatarOf(id)} stream={p.stream} status={p.status} video={isVideo} lead={id === leadId} />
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
        {isVideo && <FlipCameraButton camera={g.camera} />}
        <button type="button" className="call-btn decline" onClick={g.leaveCall} title="Leave call">
          <HangUpIcon />
          <small>Leave</small>
        </button>
      </div>
    </CallWindow>
  );
}

export default GroupCallScreen;
