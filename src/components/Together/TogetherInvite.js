import { TOGETHER_KINDS } from '../../utils/together';

// "X wants to draw with you"  [Join] [Not now]
function TogetherInvite({ invite, name, onAccept, onDecline }) {
  const { icon, inviteText } = TOGETHER_KINDS[invite.kind];
  return (
    <div className="reminder-toast together-invite" role="alert">
      <span>
        {icon} <b>{name}</b> {inviteText}
      </span>
      <button type="button" onClick={onAccept}>
        Join
      </button>
      <button type="button" className="muted" onClick={onDecline}>
        Not now
      </button>
    </div>
  );
}

export default TogetherInvite;
