// Call ni ring - koi audio file vagar, browser na WebAudio thi banavelo awaaj.
//   'incoming' = aavto call (be vaar "tring tring")
//   'outgoing' = hu call karu chhu (dhimu "tuuu... tuuu...")
let ctx = null;
let timer = null;

function beep(freqs, duration, volume) {
  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.02);
  gain.gain.setValueAtTime(volume, now + duration - 0.05);
  gain.gain.linearRampToValueAtTime(0, now + duration);
  gain.connect(ctx.destination);
  freqs.forEach((f) => {
    const osc = ctx.createOscillator();
    osc.frequency.value = f;
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + duration);
  });
}

export function startRing(kind) {
  stopRing();
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume?.();
  } catch {
    return; // browser awaaj nathi aapto - ring vagar chalse
  }
  const play = () => {
    if (kind === 'incoming') {
      beep([880, 1320], 0.35, 0.12);
      setTimeout(() => ctx && beep([880, 1320], 0.35, 0.12), 450);
    } else {
      beep([440, 480], 1.2, 0.06);
    }
  };
  play();
  timer = setInterval(play, kind === 'incoming' ? 2000 : 3000);
}

export function stopRing() {
  clearInterval(timer);
  timer = null;
}
