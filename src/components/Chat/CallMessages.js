import { useEffect, useState } from 'react';
import useBackClose from '../../hooks/useBackClose';
import { keepFocus } from '../../utils/keyboard';
import Avatar from './Avatar';
import { SendIcon } from './Icons';

// Ek message: video upar fakt DP ane lakhan (naam / patti vagar). Tap -> javab
function MessageCard({ item, onReply }) {
  const canReply = !item.locked && !item.mine;
  const Card = canReply ? 'button' : 'div';
  return (
    <Card className={'call-msg' + (item.leaving ? ' leaving' : '')} aria-label={`${item.title}: ${item.text}`} {...(canReply && { type: 'button', onClick: onReply, title: 'Tap to reply' })}>
      {!item.locked && <Avatar name={item.name} url={item.photo} size="sm" />}
      <span>{item.text}</span>
    </Card>
  );
}

// Call ni moti screen upar aavta message + tya j javab.
//   messages = useCallMessages(), onReply(chat, text) -> Promise (na mokalay to Error)
function CallMessages({ messages, onReply }) {
  const { me, items, target, setTarget, show, clear, setOnScreen } = messages;
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setOnScreen(true);
    return () => setOnScreen(false);
  }, [setOnScreen]);

  const close = () => {
    setTarget(null);
    setText('');
    setError('');
  };
  useBackClose(target, close);

  const send = async (e) => {
    e.preventDefault();
    const reply = text.trim();
    if (!reply || sending) return;
    setSending(true);
    setError('');
    try {
      await onReply(target.chat, reply);
      setText('');
      setTarget({ chat: target.chat, replyTo: target.replyTo }); // box khulu rahe, e j chat mate
      show({ id: `mine-${Date.now()}`, title: 'You', name: me.name, photo: me.photo, text: reply, mine: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={'call-chat' + (target ? ' replying' : '')} aria-live="polite">
      {items.some((x) => !x.leaving) && (
        <button type="button" className="call-msgs-close" onMouseDown={keepFocus} onClick={clear} title="Hide messages" aria-label="Hide messages">
          ✕
        </button>
      )}
      <div className="call-msgs">
        {items.map((item) => (
          <MessageCard key={item.id} item={item} onReply={() => setTarget(item)} />
        ))}
      </div>
      {target && (
        <form className="call-reply" onSubmit={send}>
          {error && <small className="form-error">{error}</small>}
          <div>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Message ${target.replyTo}`}
              aria-label={`Message ${target.replyTo}`}
              maxLength={5000}
              enterKeyHint="send"
              autoFocus
            />
            <button type="submit" onMouseDown={keepFocus} title="Send" aria-label="Send reply">
              <SendIcon />
            </button>
            <button type="button" onClick={close} title="Close" aria-label="Close reply">
              ✕
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default CallMessages;
