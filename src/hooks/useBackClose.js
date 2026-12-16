import { useEffect, useRef } from 'react';
import { openLayer } from '../utils/backStack';

// open hoy tya sudhi phone nu "back" app bandh karva ne badle onClose chalave (utils/backStack.js)
export default function useBackClose(open, onClose, { atBottom = false } = {}) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const isOpen = Boolean(open);
  useEffect(() => {
    if (!isOpen) return undefined;
    return openLayer({ close: () => closeRef.current() }, { atBottom });
  }, [isOpen, atBottom]);
}
