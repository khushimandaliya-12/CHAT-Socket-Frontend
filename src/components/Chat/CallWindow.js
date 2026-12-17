import { useEffect, useRef, useState } from 'react';
import useBackClose from '../../hooks/useBackClose';
import useDraggable from '../../hooks/useDraggable';
import CallMessages from './CallMessages';
import { ChatIcon, ExpandIcon, ShrinkIcon } from './Icons';

// Call ni bari (1-to-1 ane group banne): aakhi screen athva nani (chat vaapri shakay).
// Nani hoy tyare: kheschi ne jya muko tya j sthir rahe (pachhal chat scroll thay), tap karo etle fari moti.
// Andar nu (video / awaaj) e j rahe che, fakt class badlay che, etle call atke nahi.
// canHide = video chalu: khali jagya par tap -> button / naam chhupay, fari tap -> pachha aave.
//   children function hoy to ene "low" male: niche button / lakhvanu box nathi, e jagya vaapri shakay
// messages = useCallMessages(): moti screen upar aavta message. onReply(chat, text) = mokalo.
//   chatWith = { chat, replyTo }: 💬 button thi kone message jay (aa call ni vyakti / group)
// ringing = aavto call: back thi kai na thay (Accept / Decline j)
function CallWindow({ className, label, ringing = false, canHide = false, messages, onReply, chatWith, mini, onMiniChange, children }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (mini || !canHide) setHidden(false); // fari moti kare ke video jay to button dekhay j
  }, [mini, canHide]);
  // Nani bari, button, message ke nana video par tap nu potanu kaam che: e j tap thi button na chhupavva.
  // Aangli adke tyare j nondho, karan ke click aave tya sudhi ma video ni adla-badli thai gai hoy.
  const tapTaken = useRef(false);
  const onTapStart = (e) => {
    tapTaken.current = mini || Boolean(e.target.closest('button, .call-small, .call-chat'));
  };
  const toggleHidden = (e) => {
    if (canHide && !tapTaken.current && !e.target.closest('button')) setHidden((v) => !v);
  };

  useBackClose(!mini, () => !ringing && onMiniChange(true)); // phone nu back -> nani bari
  const { dragging, props } = useDraggable({ enabled: mini, onTap: () => onMiniChange(false) });
  const chatting = !mini && !ringing; // moti screen ma message chale
  const low = hidden && !messages.target;
  const classes = ['call-screen', className, mini && 'mini', hidden && 'clean', low && 'low', dragging && 'dragging'];
  return (
    <div
      className={classes.filter(Boolean).join(' ')}
      role="dialog"
      aria-label={label}
      onPointerDownCapture={onTapStart}
      onClick={toggleHidden}
      {...props}
    >
      {typeof children === 'function' ? children(low) : children}
      {chatting && <CallMessages messages={messages} onReply={onReply} />}
      {chatting && !messages.target && (
        <button type="button" className="call-corner call-message" onClick={() => messages.setTarget(chatWith)} title="Send a message">
          <ChatIcon />
        </button>
      )}
      <button type="button" className="call-corner call-resize" onClick={() => onMiniChange(!mini)} title={mini ? 'Full screen' : 'Minimise'}>
        {mini ? <ExpandIcon /> : <ShrinkIcon />}
      </button>
    </div>
  );
}

export default CallWindow;
