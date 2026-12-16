import { useEffect, useRef, useState } from 'react';
import useBackClose from '../../hooks/useBackClose';
import useDraggable from '../../hooks/useDraggable';
import { ExpandIcon, ShrinkIcon } from './Icons';

// Call ni bari (1-to-1 ane group banne): aakhi screen athva nani (chat vaapri shakay).
// Nani hoy tyare: kheschi ne jya muko tya j sthir rahe (pachhal chat scroll thay), tap karo etle fari moti.
// Andar nu (video / awaaj) e j rahe che, fakt class badlay che, etle call atke nahi.
// canHide = video chalu: khali jagya par tap -> button / naam chhupay, fari tap -> pachha aave.
// ringing = aavto call: back thi kai na thay (Accept / Decline j)
function CallWindow({ className, label, ringing = false, canHide = false, mini, onMiniChange, children }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (mini || !canHide) setHidden(false); // fari moti kare ke video jay to button dekhay j
  }, [mini, canHide]);
  const startedMini = useRef(false); // nani bari par tap = moti karvi; e j tap thi button na chhupavva
  const toggleHidden = (e) => {
    if (canHide && !startedMini.current && !e.target.closest('button, .call-small')) setHidden((v) => !v);
  };

  useBackClose(!mini, () => !ringing && onMiniChange(true)); // phone nu back -> nani bari
  const { dragging, props } = useDraggable({ enabled: mini, onTap: () => onMiniChange(false) });
  const classes = ['call-screen', className, mini && 'mini', hidden && 'clean', dragging && 'dragging'];
  return (
    <div
      className={classes.filter(Boolean).join(' ')}
      role="dialog"
      aria-label={label}
      onPointerDownCapture={() => (startedMini.current = mini)}
      onClick={toggleHidden}
      {...props}
    >
      {children}
      <button type="button" className="call-resize" onClick={() => onMiniChange(!mini)} title={mini ? 'Full screen' : 'Minimise'}>
        {mini ? <ExpandIcon /> : <ShrinkIcon />}
      </button>
    </div>
  );
}

export default CallWindow;
