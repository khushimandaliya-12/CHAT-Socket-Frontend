import { useEffect, useRef, useState } from 'react';
import Avatar from './Avatar';
import { HangUpIcon, MicIcon, MicOffIcon, PhoneIcon, VideoIcon, VideoOffIcon } from './Icons';

// <video> / <audio> ma MediaStream muko (React ma srcObject sidhu nathi lagatu)
function MediaEl({ stream, kind = 'video', ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream || null;
  }, [stream]);
  return kind === 'audio' ? <audio ref={ref} autoPlay /> : <video ref={ref} autoPlay playsInline {...props} />;
}

// 75 sec -> "01:15"
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// Call ni aakhi screen (STEP 5 + 6)
//   ringing  -> aavto call: Accept / Decline
//   calling  -> me call karyo: "Calling..." + Cancel
//   connecting / active -> video (motu samne nu, nanu maru) athva awaaj (avatar) + buttons
function CallScreen({ c, peer }) {
  const { call, localStream, remoteStream, muted, cameraOff } = c;
  const [seconds, setSeconds] = useState(0);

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
    active: clock(seconds),
  }[call.status];
  const showVideos = isVideo && (call.status === 'active' || call.status === 'connecting' || call.status === 'calling');

  return (
    <div className={`call-screen ${isVideo ? 'video' : 'audio'} ${call.status}`} role="dialog" aria-label="Call">
      {/* Samne nu video (motu) */}
      {showVideos && remoteStream && <MediaEl stream={remoteStream} className="call-remote" />}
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

      {/* Maru video (nanu, khune) - aaynani jem ultu */}
      {showVideos && localStream && (
        <div className={'call-local' + (cameraOff ? ' off' : '')}>
          <MediaEl stream={localStream} muted />
          {cameraOff && <span>Camera off</span>}
        </div>
      )}

      {/* Buttons */}
      <div className="call-controls">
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
            <button type="button" className="call-btn decline" onClick={() => c.endCall()} title="End call">
              <HangUpIcon />
              <small>{call.status === 'calling' ? 'Cancel' : 'End'}</small>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default CallScreen;
