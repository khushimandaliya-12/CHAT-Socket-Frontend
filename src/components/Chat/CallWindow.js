import useBackClose from '../../hooks/useBackClose';
import useDraggable from '../../hooks/useDraggable';
import { ExpandIcon, ShrinkIcon } from './Icons';

// Call ni bari (1-to-1 ane group banne): aakhi screen athva nani (chat vaapri shakay).
// Nani hoy tyare: kheschi ne jya muko tya j sthir rahe (pachhal chat scroll thay), tap karo etle fari moti.
// Andar nu (video / awaaj) e j rahe che, fakt class badlay che, etle call atke nahi.
// ringing = aavto call: back thi kai na thay (Accept / Decline j)
function CallWindow({ className, label, ringing = false, mini, onMiniChange, children }) {
  useBackClose(!mini, () => !ringing && onMiniChange(true)); // phone nu back -> nani bari
  const { dragging, props } = useDraggable({ enabled: mini, onTap: () => onMiniChange(false) });
  const classes = ['call-screen', className, mini && 'mini', dragging && 'dragging'];
  return (
    <div className={classes.filter(Boolean).join(' ')} role="dialog" aria-label={label} {...props}>
      {children}
      <button type="button" className="call-resize" onClick={() => onMiniChange(!mini)} title={mini ? 'Full screen' : 'Minimise'}>
        {mini ? <ExpandIcon /> : <ShrinkIcon />}
      </button>
    </div>
  );
}

export default CallWindow;
