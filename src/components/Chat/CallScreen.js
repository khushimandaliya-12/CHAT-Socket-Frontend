import { useEffect, useRef, useState } from 'react';
import useDraggable from '../../hooks/useDraggable';
import Avatar from './Avatar';
import CallWindow from './CallWindow';
import FlipCameraButton from './FlipCameraButton';
import MediaEl from './MediaEl';
import { HangUpIcon, MicIcon, MicOffIcon, PhoneIcon, VideoIcon, VideoOffIcon } from './Icons';

// Banne video: motu (aakhi screen) + nanu (khune, khasedi shakay).
// Nana par tap -> banne ni jagya badlay. <video> e j rahe che, fakt class badlay che, etle awaaj atke nahi.
// mini = aakhi call nani che: hamesha samne valu video j dekhay.
function CallVideos({ localStream, remoteStream, cameraOff, mirror, calling, mini, floorRef }) {
  const [swapped, setSwapped] = useState(false);
  const canSwap = !!(localStream && remoteStream);
  const mineIsBig = canSwap && swapped && !mini;
  const swap = () => canSwap && setSwapped((v) => !v);
  const { dragging, props: dragProps } = useDraggable({ enabled: !calling && !mini, snap: true, floorRef, onTap: swap });

  const small = {
    className: 'call-small' + (calling ? '' : ' movable') + (dragging ? ' dragging' : ''),
    ...dragProps,
    ...(canSwap && {
      role: 'button',
      tabIndex: 0,
      'aria-label': 'Swap videos',
      onKeyDown: (e) => e.key === 'Enter' && swap(),
    }),
  };
  const big = { className: 'call-big' };

  return (
    <>
      {remoteStream && (
        <div {...(mineIsBig ? small : big)}>
          <MediaEl stream={remoteStream} />
        </div>
      )}
      {localStream && (
        <div {...(mineIsBig ? big : small)}>
          {/* Aagal na camera ma maru video aaynani jem ultu */}
          <MediaEl stream={localStream} muted className={(mirror ? 'mirror' : '') + (cameraOff ? ' off' : '')} />
          {cameraOff && <span>Camera off</span>}
        </div>
      )}
    </>
  );
}

// 75 sec -> "01:15"
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// Call ni aakhi screen (STEP 5 + 6)
//   ringing  -> aavto call: Accept / Decline
//   calling  -> me call karyo: "Calling..." + Cancel
//   connecting / active -> video (motu samne nu, nanu maru; tap thi adla-badli) athva awaaj (avatar) + buttons
function CallScreen({ c, peer, messages, onReply }) {
  const { call, localStream, remoteStream, muted, cameraOff } = c;
  const [seconds, setSeconds] = useState(0);
  const [mini, setMini] = useState(false);
  const controlsRef = useRef(null);

  // Navo call hamesha moti screen ma khule
  useEffect(() => {
    if (!call) setMini(false);
  }, [call]);

  // Vaat chalu thay pachhi samay gano
  useEffect(() => {
    if (call?.status !== 'active') return setSeconds(0);
    const tick = () => setSeconds(Math.floor((Date.now() - call.startedAt) / 1000));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [call?.status, call?.startedAt]);

  if (!call) return null;
  const isVideo = call.type === 'video';
  const name = peer?.name || call.peerName;
  const statusText = {
    ringing: `Incoming ${isVideo ? 'video' : 'voice'} call...`,
    calling: 'Calling...',
    connecting: 'Connecting...',
    active: call.reconnecting ? 'Reconnecting...' : clock(seconds),
  }[call.status];
  const showVideos = isVideo && (call.status === 'active' || call.status === 'connecting' || call.status === 'calling');

  return (
    <CallWindow
      className={`${isVideo ? 'video' : 'audio'} ${call.status}`}
      label="Call"
      ringing={call.status === 'ringing'}
      canHide={showVideos && Boolean(remoteStream)}
      mini={mini}
      onMiniChange={setMini}
      messages={messages}
      onReply={onReply}
      chatWith={{ chat: { type: 'user', id: call.peerId }, replyTo: name }}
    >
      {(low) => (
        <>
          {showVideos && (
            <CallVideos
              localStream={localStream}
              remoteStream={remoteStream}
              cameraOff={cameraOff}
              mirror={c.camera.facing === 'user'}
              calling={call.status === 'calling'}
              mini={mini}
              floorRef={low ? undefined : controlsRef} // button chhupela hoy to nanu video chhek niche jai shake
            />
          )}
          {/* Voice call ma fakt awaaj */}
          {!isVideo && remoteStream && <MediaEl stream={remoteStream} kind="audio" />}

          {/* Avatar + naam + sthiti (video chalu hoy tyare upar nanu) */}
          <div className={'call-info' + (showVideos && remoteStream ? ' over-video' : '')}>
            {!(showVideos && remoteStream) && (
              <div className="call-avatar">
                <span className="ring r1" />
                <span className="ring r2" />
                <Avatar name={name} url={peer?.avatar_url} size="xl" />
              </div>
            )}
            <h2>{name}</h2>
            <p>{statusText}</p>
          </div>

          {/* Buttons */}
          <div className="call-controls" ref={controlsRef}>
            {call.status === 'ringing' ? (
              <>
                <button type="button" className="call-btn decline" onClick={c.rejectCall} title="Decline">
                  <HangUpIcon />
                  <small>Decline</small>
                </button>
                <button type="button" className="call-btn accept" onClick={c.acceptCall} title="Accept">
                  {isVideo ? <VideoIcon /> : <PhoneIcon />}
                  <small>Accept</small>
                </button>
              </>
            ) : (
              <>
                <button type="button" className={'call-btn' + (muted ? ' on' : '')} onClick={c.toggleMute} title={muted ? 'Unmute' : 'Mute'}>
                  {muted ? <MicOffIcon /> : <MicIcon />}
                  <small>{muted ? 'Unmute' : 'Mute'}</small>
                </button>
                {isVideo && (
                  <button type="button" className={'call-btn' + (cameraOff ? ' on' : '')} onClick={c.toggleCamera} title="Camera">
                    {cameraOff ? <VideoOffIcon /> : <VideoIcon />}
                    <small>{cameraOff ? 'Camera on' : 'Camera off'}</small>
                  </button>
                )}
                {isVideo && <FlipCameraButton camera={c.camera} />}
                <button type="button" className="call-btn decline" onClick={() => c.endCall()} title="End call">
                  <HangUpIcon />
                  <small>{call.status === 'calling' ? 'Cancel' : 'End'}</small>
                </button>
              </>
            )}
          </div>
        </>
      )}
    </CallWindow>
  );
}

export default CallScreen;
