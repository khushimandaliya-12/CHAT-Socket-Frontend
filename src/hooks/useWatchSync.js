import { useCallback, useEffect, useRef, useState } from 'react';
import socket from '../services/socket';
import { createPlayer } from '../services/youtubePlayer';

// ======================================================================
//  Banne na YouTube player ek j second par rakho.
//
//  "want" = server pramane video nu haal { videoId, playing, position, at }.
//   - Server kahe ke badlayu       -> player ne want jevu karo (apply)
//   - Player want thi JUDU kare    -> user e jate dabavyu, etle server ne kaho (tell)
//   - Dhime dhime aagal-pachal     -> thodu fast / slow, vadhu hoy to sidho kudko (tick)
// ======================================================================
const STATE = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };
const TICK_MS = 250;
const SYNC_MS = 5000;
const SETTLE_MS = 1500; // aapne player ne kahyu pachhi aatli vaar na ferfar user na na ganva
const SEEK_GAP_MS = 4000; // vaaram vaar kudka nahi
const BIG_DRIFT = 1.5; // second: aatla thi vadhu to kudko
const SMALL_DRIFT = 0.3; // aatla thi vadhu to fast / slow
const DRIFT_OK = 0.1;

const ERRORS = {
  2: 'This video link is not valid',
  100: 'This video was removed or is private',
  101: "The owner doesn't allow this video outside YouTube. Try another one",
  150: "The owner doesn't allow this video outside YouTube. Try another one",
};

export default function useWatchSync({ video, me, onError }) {
  const boxRef = useRef(null);
  const [videoId, setVideoId] = useState(video.videoId);
  const [needsTap, setNeedsTap] = useState(false); // browser e jate chalva na didhu: user play dabave
  const errorRef = useRef(onError);
  errorRef.current = onError;

  // React state ma na rakhay evu badhu (second ma ghani vaar badlay)
  const s = useRef({
    player: null,
    loadedId: null,
    want: null,
    wantBy: null,
    seq: 0,
    delay: 0, // server thi aavta lagto samay (second)
    settleUntil: 0,
    lastSeek: 0,
    seen: null, // chhelle joyeli jagya { time, now }: user e kudko maryo e pakadva
    hasPlayed: false,
    rate: 1,
  }).current;

  const target = useCallback(() => s.want.position + (s.want.playing ? (performance.now() - s.want.at) / 1000 : 0), [s]);

  const setWant = useCallback(
    ({ videoId: id, playing, position }, by) => {
      s.want = { videoId: id, playing, position: playing ? position + s.delay : position, at: performance.now() };
      s.wantBy = by;
      setVideoId(id);
    },
    [s],
  );

  const setRate = useCallback(
    (rate) => {
      if (s.rate === rate) return;
      s.rate = rate;
      s.player.setPlaybackRate(rate);
    },
    [s],
  );

  // Player ne want jevu karo
  const apply = useCallback(() => {
    const { player, want } = s;
    if (!player || !want.videoId) return;
    const now = performance.now();
    s.settleUntil = now + SETTLE_MS;
    s.seen = null;
    setNeedsTap(false);

    const load = () => {
      const options = { videoId: want.videoId, startSeconds: target() };
      if (s.loadedId !== want.videoId) s.hasPlayed = false;
      s.loadedId = want.videoId;
      if (want.playing) player.loadVideoById(options);
      else player.cueVideoById(options);
    };
    if (s.loadedId !== want.videoId) return load();

    const state = player.getPlayerState();
    const gap = Math.abs(target() - player.getCurrentTime());
    if (want.playing) {
      if (gap > BIG_DRIFT || state === STATE.ENDED) {
        s.lastSeek = now;
        player.seekTo(target(), true);
      }
      if (state !== STATE.PLAYING) player.playVideo();
      return;
    }
    if (state === STATE.UNSTARTED || state === STATE.CUED) return load(); // ahi seekTo video chalu kari de
    if (state === STATE.ENDED && gap < BIG_DRIFT) return;
    player.pauseVideo();
    if (gap > SMALL_DRIFT) player.seekTo(want.position, true);
  }, [s, target]);

  // User e player ma jate dabavyu: badha ne kaho
  const tell = useCallback(
    (playing, position) => {
      s.seq += 1;
      setWant({ videoId: s.want.videoId, playing, position }, me);
      socket.emit('together:playback', { videoId: s.want.videoId, playing, position, seq: s.seq });
    },
    [s, me, setWant],
  );

  const changeVideo = (id) => {
    s.seq += 1;
    socket.emit('together:video', { videoId: id, seq: s.seq }); // server banne ne pachhu mokle tyare chale
  };

  const askServer = useCallback(() => {
    const { seq } = s;
    const sentAt = performance.now();
    socket.timeout(SYNC_MS).emit('together:sync', {}, (err, now) => {
      if (err || seq !== s.seq) return; // aatli var ma me kai dabavyu: aa javab juno
      s.delay = (performance.now() - sentAt) / 2000;
      const changed = now.videoId !== s.want.videoId || now.playing !== s.want.playing;
      setWant(now, s.wantBy);
      if (changed) apply();
    });
  }, [s, setWant, apply]);

  // ---------- Server taraf thi ----------
  useEffect(() => {
    setWant(video, null);
    apply();
  }, [video, setWant, apply]);

  useEffect(() => {
    const onVideo = ({ by, seq, ...next }) => {
      if (by === me && seq < s.seq) return; // mara juna dabavya no padgho
      if (by === me && s.wantBy === me && next.videoId === s.want.videoId) return; // mara player ma thai j gayu che
      setWant(next, by);
      apply();
    };
    socket.on('together:video', onVideo);
    const timer = setInterval(askServer, SYNC_MS);
    // Phone app pachhal jay to browser video roke che; pacha aavo tyare server jevu karo
    const onVisible = () => {
      if (document.hidden) return;
      apply();
      askServer();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      socket.off('together:video', onVideo);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [s, me, setWant, apply, askServer]);

  // ---------- Player taraf thi ----------
  const onStateChange = useCallback(
    (state) => {
      const { player, want } = s;
      const settling = performance.now() < s.settleUntil;
      if (state === STATE.PLAYING) {
        s.hasPlayed = true;
        setNeedsTap(false);
        if (want.playing) return;
        if (settling) player.pauseVideo(); // aapna "pause" pehla no modo padelo "play"
        else tell(true, player.getCurrentTime());
      } else if (state === STATE.PAUSED) {
        if (want.playing && s.hasPlayed && !settling && !document.hidden) tell(false, player.getCurrentTime());
      } else if (state === STATE.ENDED) {
        if (want.playing) tell(false, player.getDuration());
      }
    },
    [s, tell],
  );

  const tick = useCallback(() => {
    const { player, want } = s;
    const now = performance.now();
    if (!player || !want.videoId || now < s.settleUntil) return;
    const state = player.getPlayerState();
    const time = player.getCurrentTime();
    const buffering = state === STATE.BUFFERING;
    if (!buffering && state !== STATE.PLAYING && state !== STATE.PAUSED) {
      if (want.playing && state !== STATE.ENDED) setNeedsTap(true);
      return;
    }

    // User e aagal-pachal karyu? (buffer thatu hoy to pan turant kaho, bija ne raah na jovdavo)
    const before = s.seen;
    s.seen = { time, now };
    if (before) {
      const moved = time - before.time;
      if (moved < -1 || moved > ((now - before.now) / 1000) * 1.5 + 1) return tell(want.playing, time);
    }

    if (buffering) return; // net dhimu: chalu thay pachhi mel besadishu
    if (state === STATE.PAUSED) {
      if (want.playing) setNeedsTap(true);
      return;
    }
    if (!want.playing) return;

    const drift = target() - time; // + = hu pachhal chhu
    if (target() >= player.getDuration()) return setRate(1);
    if (Math.abs(drift) > BIG_DRIFT) {
      if (now - s.lastSeek < SEEK_GAP_MS) return;
      setRate(1);
      s.lastSeek = now;
      s.seen = null;
      s.settleUntil = now + SETTLE_MS;
      player.seekTo(target(), true);
    } else if (Math.abs(drift) > SMALL_DRIFT) setRate(drift > 0 ? 1.25 : 0.75);
    else if (Math.abs(drift) < DRIFT_OK || Math.sign(drift) !== Math.sign(s.rate - 1)) setRate(1);
  }, [s, target, tell, setRate]);

  // ---------- Pehlo video aave tyare player banavo ----------
  const hasVideo = Boolean(videoId);
  useEffect(() => {
    if (!hasVideo) return undefined;
    let closed = false;
    let created = null;
    let timer = null;
    createPlayer(boxRef.current, s.want.videoId, {
      onReady: () => {
        if (closed) return;
        s.player = created;
        apply();
        timer = setInterval(tick, TICK_MS);
      },
      onStateChange: ({ data }) => s.player && onStateChange(data),
      onError: ({ data }) => errorRef.current(ERRORS[data] || 'This video could not be played. Try another one'),
    })
      .then((player) => {
        created = player;
        if (closed) player.destroy();
      })
      .catch((err) => !closed && errorRef.current(err.message));
    return () => {
      closed = true;
      clearInterval(timer);
      s.player = null;
      s.loadedId = null;
      s.rate = 1;
      created?.destroy();
    };
  }, [hasVideo, s, apply, tick, onStateChange]);

  return { boxRef, videoId, needsTap, changeVideo };
}
