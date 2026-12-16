import { useCallback, useRef } from 'react';

const NEAR_BOTTOM = 60; // aatla px ma hoy to "chhelle chhu" gano

// Message ni yaadi nani / moti thay (jem ke keyboard khule) tyare user chhelle hoy to chhelle j rakho.
// Vaapro: <div ref={useKeepBottom()}>
export default function useKeepBottom() {
  const stop = useRef(null);
  return useCallback((list) => {
    stop.current?.();
    stop.current = null;
    if (!list || !window.ResizeObserver) return;

    let atBottom = true;
    const onScroll = () => {
      atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_BOTTOM;
    };
    const observer = new ResizeObserver(() => {
      if (atBottom) list.scrollTop = list.scrollHeight;
    });
    list.addEventListener('scroll', onScroll, { passive: true });
    observer.observe(list);
    stop.current = () => {
      list.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, []);
}
