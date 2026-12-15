import { useEffect, useRef } from 'react';

const DURATION = 3500; // ms
const COLORS = ['#ff5a5f', '#ffb400', '#00a699', '#4f7cff', '#ff7ac6', '#7bc862', '#a695e7'];
const rand = (min, max) => min + Math.random() * (max - min);

// Dar effect na kan (particle): banavo (make) ane dar frame e chalavo + doro (draw). t = 0..1 (samay)
const KINDS = {
  confetti: {
    count: 160,
    make: (w) => ({ x: rand(0, w), y: rand(-200, -10), vx: rand(-1.5, 1.5), vy: rand(2, 5), r: rand(0, 6.28), vr: rand(-0.2, 0.2), s: rand(6, 11), c: COLORS[(Math.random() * COLORS.length) | 0] }),
    draw: (ctx, p) => {
      p.x += p.vx + Math.sin(p.y / 30);
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    },
  },
  hearts: {
    count: 45,
    make: (w, h) => ({ x: rand(0, w), y: rand(h, h + 300), vy: rand(1.5, 3.5), s: rand(18, 38), phase: rand(0, 6.28) }),
    draw: (ctx, p, t) => {
      p.y -= p.vy;
      p.phase += 0.05;
      ctx.globalAlpha = Math.max(0, 1 - t * 0.6);
      ctx.font = `${p.s}px serif`;
      ctx.fillText('❤️', p.x + Math.sin(p.phase) * 18, p.y);
      ctx.globalAlpha = 1;
    },
  },
  snow: {
    count: 130,
    make: (w) => ({ x: rand(0, w), y: rand(-300, 0), vy: rand(1, 2.6), s: rand(2, 5), phase: rand(0, 6.28) }),
    draw: (ctx, p) => {
      p.y += p.vy;
      p.phase += 0.03;
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255, 255, 255, .92)';
      ctx.shadowColor = 'rgba(120, 160, 255, .6)';
      ctx.shadowBlur = 6;
      ctx.arc(p.x + Math.sin(p.phase) * 12, p.y, p.s, 0, 6.28);
      ctx.fill();
      ctx.shadowBlur = 0;
    },
  },
  // Fireworks: ghana "rocket" alag alag samaye phute, dar ek ma 50 chamakta kan
  fireworks: {
    count: 7,
    make: (w, h) => ({ x: rand(w * 0.15, w * 0.85), y: rand(h * 0.15, h * 0.5), at: rand(0, 0.55), c: COLORS[(Math.random() * COLORS.length) | 0], sparks: null }),
    draw: (ctx, p, t) => {
      if (t < p.at) return;
      if (!p.sparks) {
        p.sparks = Array.from({ length: 50 }, (_, i) => {
          const a = (i / 50) * 6.28;
          const v = rand(2, 5);
          return { x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 };
        });
      }
      ctx.fillStyle = p.c;
      for (const s of p.sparks) {
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.05; // gurutvakarshan
        s.vx *= 0.985;
        s.life -= 0.012;
        if (s.life <= 0) continue;
        ctx.globalAlpha = s.life;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.4, 0, 6.28);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  },
};

// Aakhi screen par effect animation (click thi nikadi shakay nahi - mouse niche jaay). Puru thay etle onDone.
function EffectOverlay({ effect, onDone }) {
  const canvasRef = useRef(null);
  const doneRef = useRef(onDone); // taju onDone (badlay to animation fari sharu na thay)
  doneRef.current = onDone;

  useEffect(() => {
    const kind = KINDS[effect];
    const canvas = canvasRef.current;
    if (!kind || !canvas) return doneRef.current();
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const particles = Array.from({ length: kind.count }, () => kind.make(w, h));
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const t = (now - start) / DURATION;
      ctx.clearRect(0, 0, w, h);
      if (t >= 1) return doneRef.current();
      canvas.style.opacity = t > 0.85 ? String((1 - t) / 0.15) : '1'; // chhelle dhime jaay
      particles.forEach((p) => kind.draw(ctx, p, t));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [effect]);

  return <canvas ref={canvasRef} className="effect-overlay" aria-hidden="true" />;
}

export default EffectOverlay;
