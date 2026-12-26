import { useEffect, useRef, useState } from 'react';
import useBackClose from '../../hooks/useBackClose';
import { EFFECTS } from '../../utils/effects';
import {
  AttachIcon,
  BellOffIcon,
  BrushIcon,
  CalendarIcon,
  ClockIcon,
  EditIcon,
  GameIcon,
  ImageIcon,
  PlusIcon,
  PollIcon,
  SelectIcon,
  SparkleIcon,
  WatchIcon,
} from './Icons';

// Message box no ＋ button: ochha vaprata badha kaam ek j dropdown ma.
//   items na handler na aave (jem ke private chat ma poll) to e line na dekhay.
//   Nani screen par 📎 ane 🖼️ pan ahi (message box ma lakhva ni jagya rahe), CSS "composer-narrow".
function ComposerMenu({
  disabled,
  onOpen, // menu khule tyare (emoji picker bandh karva)
  onAttach,
  onPickMedia,
  onDoodle,
  onDrawTogether,
  onWatchTogether,
  onPlayTogether,
  onCreatePoll,
  onCreateChecklist,
  onCreateEvent,
  onSchedule,
  canSchedule, // lakhelu hoy to j pachhi mokli shakay
  silent,
  onToggleSilent,
  effect,
  onEffectChange,
}) {
  const [view, setView] = useState(null); // null = bandh | 'main' | 'effects'
  const wrapRef = useRef(null);
  const open = view !== null;
  useBackClose(open, () => setView(null));

  // Bahar click ke Esc thi bandh
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !wrapRef.current?.contains(e.target) && setView(null);
    const onKey = (e) => e.key === 'Escape' && setView(null);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) onOpen?.();
    setView(open ? null : 'main');
  };

  // Kaam karo ane menu bandh
  const choose = (action) => () => {
    setView(null);
    action();
  };

  const create = [
    { label: 'Attach files', Icon: AttachIcon, action: onAttach, narrow: true },
    { label: 'Photos & videos', Icon: ImageIcon, action: onPickMedia, narrow: true },
    { label: 'Doodle', Icon: EditIcon, action: onDoodle },
    { label: 'Draw together', Icon: BrushIcon, action: onDrawTogether },
    { label: 'Watch together', Icon: WatchIcon, action: onWatchTogether },
    { label: 'Play together', Icon: GameIcon, action: onPlayTogether },
    { label: 'Poll', Icon: PollIcon, action: onCreatePoll },
    { label: 'Checklist', Icon: SelectIcon, action: onCreateChecklist },
    { label: 'Plan / event', Icon: CalendarIcon, action: onCreateEvent },
  ].filter((item) => item.action);

  return (
    <span className="composer-menu-wrap" ref={wrapRef}>
      <button
        type="button"
        className={'composer-icon composer-plus' + (open ? ' on open' : '')}
        onClick={toggle}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="More options"
        title="More options"
      >
        <PlusIcon />
      </button>

      {view === 'main' && (
        <div className="composer-menu" role="menu">
          {create.map(({ label, Icon, action, narrow }) => (
            <button key={label} type="button" role="menuitem" className={narrow ? 'composer-narrow' : ''} onClick={choose(action)}>
              <Icon />
              {label}
            </button>
          ))}
          <div className="composer-menu-sep" />
          <button type="button" role="menuitem" onClick={() => setView('effects')}>
            <SparkleIcon />
            Send with effect
            <span className="composer-menu-end">›</span>
          </button>
          <button type="button" role="menuitemcheckbox" aria-checked={Boolean(silent)} className={silent ? 'on' : ''} onClick={choose(onToggleSilent)}>
            <BellOffIcon />
            Send silently
            {silent && <span className="composer-menu-end">✓</span>}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={choose(onSchedule)}
            disabled={!canSchedule}
            title={canSchedule ? '' : 'Type a message first'}
          >
            <ClockIcon />
            Schedule
            {!canSchedule && <small className="composer-menu-end">Type first</small>}
          </button>
        </div>
      )}

      {view === 'effects' && (
        <div className="composer-menu" role="menu">
          <button type="button" role="menuitem" className="composer-menu-back" onClick={() => setView('main')}>
            ‹ Send with effect
          </button>
          <div className="composer-menu-sep" />
          {EFFECTS.map((e) => (
            <button
              key={e.key}
              type="button"
              role="menuitemradio"
              aria-checked={effect === e.key}
              className={effect === e.key ? 'on' : ''}
              onClick={choose(() => onEffectChange(effect === e.key ? null : e.key))} // e j fari dabavo = bandh
            >
              <span className="composer-menu-emoji">{e.icon}</span>
              {e.label}
              {effect === e.key && <span className="composer-menu-end">✓</span>}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}

export default ComposerMenu;
