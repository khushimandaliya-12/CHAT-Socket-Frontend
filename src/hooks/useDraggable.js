import { useEffect, useRef, useState } from 'react';

const GAP = 12; // screen ni dhaar thi ochha ma ochhu antar
const TAP = 8; // aatla px thi ochhu khase to e tap che, drag nahi
const clamp = (n, min, max) => Math.max(min, Math.min(n, Math.max(min, max)));

// Nana box ne aangli / mouse thi khasedo. Chodo etle najik ni (dabi / jamni) dhaare chonti jay.
//   enabled  -> false hoy to khasedi na shakay
//   floorRef -> box aa element ni upar j rahe (dabay nahi)
//   onTap    -> khasedya vagar fakt dabavyu
export default function useDraggable({ enabled, floorRef, onTap }) {
  const ref = useRef(null);
  const grab = useRef(null); // box ma kai jagya e thi pakdyu
  const [pos, setPos] = useState(null); // null = CSS ni mool jagya
  const [dragging, setDragging] = useState(false);

  // Screen ni andar rahe evi jagya. stickTo: 'left' / 'right' = e dhaare chontadu
  const fit = (left, top, stickTo) => {
    const box = ref.current;
    const area = box.offsetParent;
    const maxLeft = area.clientWidth - box.offsetWidth - GAP;
    const floor = floorRef.current ? floorRef.current.offsetTop : area.clientHeight;
    const side = stickTo || (left + box.offsetWidth / 2 > area.clientWidth / 2 ? 'right' : 'left');
    const edge = side === 'right' ? maxLeft : GAP;
    return { side, left: stickTo ? edge : clamp(left, GAP, maxLeft), top: clamp(top, GAP, floor - box.offsetHeight - GAP) };
  };

  // Phone aado / ubho thay to pan box screen ni andar rahe
  useEffect(() => {
    const onResize = () => setPos((p) => (p && ref.current ? fit(p.left, p.top, p.side) : p));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });

  const onPointerDown = (e) => {
    if (!enabled || e.button !== 0 || grab.current) return;
    const box = ref.current;
    grab.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, x: e.clientX - box.offsetLeft, y: e.clientY - box.offsetTop };
    box.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const g = grab.current;
    if (g?.id !== e.pointerId) return;
    if (!g.moved && Math.hypot(e.clientX - g.startX, e.clientY - g.startY) < TAP) return;
    g.moved = true;
    setDragging(true);
    setPos(fit(e.clientX - g.x, e.clientY - g.y));
  };
  const onPointerEnd = (e) => {
    const g = grab.current;
    if (g?.id !== e.pointerId) return;
    grab.current = null;
    if (!g.moved) return e.type === 'pointerup' && onTap();
    setDragging(false);
    setPos((p) => p && fit(p.left, p.top, p.side));
  };

  return {
    dragging,
    props: {
      ref,
      style: enabled && pos ? { left: pos.left, top: pos.top, right: 'auto', bottom: 'auto' } : undefined,
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
    },
  };
}
