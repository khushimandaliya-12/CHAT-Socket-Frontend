import { useCallback, useEffect, useRef, useState } from 'react';

const GAP = 12; // screen ni dhaar thi ochha ma ochhu antar
const TAP = 8; // aatla px thi ochhu khase to e tap che, drag nahi
const clamp = (n, min, max) => Math.max(min, Math.min(n, Math.max(min, max)));

// Box ne aangli / mouse thi khasedo.
//   enabled  -> false hoy to khasedi na shakay
//   snap     -> chodo etle najik ni (dabi / jamni) dhaare chonti jay; nahi to jya chodo tya j rahe
//   floorRef -> (marji) box aa element ni upar j rahe (dabay nahi). Na aapo to chhek niche sudhi jay
//   onTap    -> khasedya vagar fakt dabavyu
//
// "want" = user e jya mukyu e jagya. Keyboard khule / phone aado thay / floorRef pacho dekhay to box kamchalau khase,
// pan want badlatu nathi, etle pachhi e potani jagya e pachho aave.
// snap vala ne chhek niche chodyo hoy to top = Infinity: niche ni hadd badlay (button chhupay / dekhay) tem box pan sathe jay.
export default function useDraggable({ enabled, snap = false, floorRef, onTap }) {
  const ref = useRef(null);
  const grab = useRef(null); // box ma kai jagya e thi pakdyu
  const want = useRef(null); // { left, top, side }
  const [pos, setPos] = useState(null); // null = CSS ni mool jagya
  const [dragging, setDragging] = useState(false);

  // Box je jagya ma fari shake e. top = e jagya kya thi sharu thay
  const getArea = useCallback(() => {
    const parent = ref.current.offsetParent;
    if (parent) return { width: parent.clientWidth, top: 0, height: floorRef?.current?.offsetTop ?? parent.clientHeight };
    // position: fixed -> kharekhar dekhato bhag (keyboard khule tyare page upar khase, e pan gano)
    const view = window.visualViewport;
    return {
      width: document.documentElement.clientWidth,
      top: view ? view.offsetTop : 0,
      height: view ? view.height : window.innerHeight,
    };
  }, [floorRef]);

  // want pramane box muko, pan screen ni andar j
  const place = useCallback(() => {
    if (!ref.current || !want.current) return;
    const box = ref.current;
    const area = getArea();
    const { left, top, side } = want.current;
    const maxLeft = area.width - box.offsetWidth - GAP;
    const edge = { left: GAP, right: maxLeft }[side];
    setPos({
      left: edge ?? clamp(left, GAP, maxLeft),
      top: area.top + clamp(top, GAP, area.height - box.offsetHeight - GAP),
    });
  }, [getArea]);

  // Chalu thay tyare fixed box ni haal ni jagya yaad rakho; bandh thay to fari mool jagya
  useEffect(() => {
    if (!enabled) {
      want.current = null;
      setPos(null);
      return;
    }
    const box = ref.current;
    if (box && !box.offsetParent) {
      want.current = { left: box.offsetLeft, top: box.offsetTop };
      place();
    }
  }, [enabled, place]);

  // Farvani jagya badlay (floorRef), phone aado / ubho, keyboard khule / bandh, page khase
  useEffect(() => {
    if (!enabled) return undefined;
    place();
    const view = window.visualViewport;
    window.addEventListener('resize', place);
    view?.addEventListener('resize', place);
    view?.addEventListener('scroll', place);
    return () => {
      window.removeEventListener('resize', place);
      view?.removeEventListener('resize', place);
      view?.removeEventListener('scroll', place);
    };
  }, [enabled, place]);

  const onPointerDown = (e) => {
    if (!enabled || e.button !== 0 || grab.current || e.target.closest('button')) return; // andar na button chalva do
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
    want.current = { left: e.clientX - g.x, top: e.clientY - g.y - getArea().top };
    place();
  };
  const onPointerEnd = (e) => {
    const g = grab.current;
    if (g?.id !== e.pointerId) return;
    grab.current = null;
    if (!g.moved) {
      if (e.type === 'pointerup') onTap();
      return;
    }
    setDragging(false);
    const box = ref.current;
    const area = getArea();
    const top = box.offsetTop - area.top;
    const atFloor = snap && top >= area.height - box.offsetHeight - GAP - TAP;
    const center = box.offsetLeft + box.offsetWidth / 2;
    want.current = {
      left: box.offsetLeft,
      top: atFloor ? Infinity : top,
      side: snap ? (center > area.width / 2 ? 'right' : 'left') : undefined,
    };
    place();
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
