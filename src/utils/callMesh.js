// ======================================================================
//  Call na jodan (WebRTC): dar vyakti sathe ek alag RTCPeerConnection. 1-to-1 ma ek j vyakti hoy.
//  React thi alag che: useCall / useGroupCall fakt "kon aavyu / kon gayu / sandesh aavyo" kahe che.
//
//  Navo aavnar "call" kare (offer mokle), juno "answer" aape.
//  Dar prayatna no potano cid (number) hoy, jethi juna prayatna na moda sandesh bhel na kare.
// ======================================================================
const CONNECT_TIMEOUT_MS = 15000;
const RETRY_DELAY_MS = 1000;
const MAX_TRIES = 3;

// send(userId, data)  -> server marfate sandesh
// onChange(peers)     -> { userId: { name, stream, status } }, status: connecting | connected | reconnecting | failed
export function createCallMesh({ iceServers, localStream, send, onChange }) {
  const members = new Map(); // userId -> { name, stream, status, pc, cid, pending, isCaller, tries, timer }

  const publish = () =>
    onChange(Object.fromEntries([...members].map(([id, { name, stream, status }]) => [id, { name, stream, status }])));

  const update = (m, patch) => {
    Object.assign(m, patch);
    publish();
  };

  const closePc = (m) => {
    clearTimeout(m.timer);
    m.pc?.close();
    m.pc = null;
    m.cid = null;
  };

  // Na jodayu: call karnar fari prayatna kare, samne valo raah juve
  const onFailed = (id, m) => {
    closePc(m);
    if (!m.isCaller || m.tries >= MAX_TRIES) return update(m, { stream: null, status: 'failed' });
    update(m, { stream: null, status: 'reconnecting' });
    m.timer = setTimeout(() => call(id), RETRY_DELAY_MS);
  };

  const openPc = (id, m, cid) => {
    closePc(m);
    const pc = new RTCPeerConnection({ iceServers });
    Object.assign(m, { pc, cid, pending: [] });
    update(m, { stream: null, status: 'connecting' });

    localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
    pc.ontrack = (e) => m.pc === pc && update(m, { stream: e.streams[0] });
    pc.onicecandidate = (e) => e.candidate && m.pc === pc && send(id, { cid, candidate: e.candidate });
    pc.onconnectionstatechange = () => {
      if (m.pc !== pc) return;
      if (pc.connectionState === 'connected') {
        clearTimeout(m.timer);
        m.tries = 0;
        update(m, { status: 'connected' });
      }
      if (pc.connectionState === 'disconnected') update(m, { status: 'reconnecting' });
      if (pc.connectionState === 'failed') onFailed(id, m);
    };
    m.timer = setTimeout(() => onFailed(id, m), CONNECT_TIMEOUT_MS);
    return pc;
  };

  const flushPending = async (m, pc) => {
    for (const c of m.pending.splice(0)) await pc.addIceCandidate(c).catch(() => {});
  };

  const add = (id, name) => {
    remove(id);
    members.set(id, { name, stream: null, status: 'connecting', pc: null, cid: null, pending: [], isCaller: false, tries: 0 });
    publish();
  };

  const remove = (id) => {
    const m = members.get(id);
    if (!m) return;
    closePc(m);
    members.delete(id);
    publish();
  };

  // Aa vyakti ne offer mokalo
  const call = async (id) => {
    const m = members.get(id);
    if (!m) return;
    m.isCaller = true;
    m.tries += 1;
    const cid = Math.random().toString(36).slice(2);
    const pc = openPc(id, m, cid);
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      if (m.pc === pc) send(id, { cid, type: 'offer', sdp: offer.sdp });
    } catch (err) {
      if (m.pc === pc) console.error('Call offer error:', err);
    }
  };

  // SURAKSHA: fakt call ma aavela (server e kahela) vyakti no sandesh j lo
  const handleSignal = async (id, data) => {
    const m = members.get(id);
    if (!m) return;
    if (data.type === 'offer') {
      m.isCaller = false; // have e call kare che, hu javab aapu
      openPc(id, m, data.cid);
    }
    if (!m.pc || m.cid !== data.cid) return; // juna prayatna no sandesh
    const pc = m.pc;
    try {
      if (data.type === 'offer') {
        await pc.setRemoteDescription({ type: 'offer', sdp: data.sdp });
        await flushPending(m, pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        if (m.pc === pc) send(id, { cid: data.cid, type: 'answer', sdp: answer.sdp });
      } else if (data.type === 'answer') {
        await pc.setRemoteDescription({ type: 'answer', sdp: data.sdp });
        await flushPending(m, pc);
      } else if (data.candidate) {
        if (pc.remoteDescription) await pc.addIceCandidate(data.candidate);
        else m.pending.push(data.candidate); // haju offer/answer nathi lagyu
      }
    } catch (err) {
      if (m.pc === pc) console.error('Call signal error:', err);
    }
  };

  // Camera badlyo: badha ne navu video (jodan fari karvu nathi padtu)
  const replaceVideo = (track) => {
    members.forEach((m) => {
      const sender = m.pc?.getSenders().find((s) => s.track?.kind === 'video');
      sender?.replaceTrack(track).catch(() => {});
    });
  };

  const close = () => {
    members.forEach(closePc);
    members.clear();
  };

  return { add, remove, call, handleSignal, replaceVideo, close };
}
