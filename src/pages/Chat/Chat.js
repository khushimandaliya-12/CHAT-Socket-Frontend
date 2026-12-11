import { useEffect, useRef, useState } from 'react';
import socket from '../../services/socket';
import { apiFetch, apiUpload } from '../../services/api';
import { MAX_FILE_SIZE_MB, MAX_FILES } from '../../config';
import { fileKind } from '../../utils/file';
import useVoiceRecorder from '../../hooks/useVoiceRecorder';
import MessageFile from '../../components/Chat/MessageFile';
import AttachmentTray from '../../components/Chat/AttachmentTray';
import Lightbox from '../../components/Chat/Lightbox';
import MediaPanel from '../../components/Chat/MediaPanel';
import Composer from '../../components/Chat/Composer';
import MessageTicks from '../../components/Chat/MessageTicks';

function Chat({ me, onLogout }) {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState(null); // jena sathe chat kari rahya chhiye
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const bottomRef = useRef(null);
  const [unread, setUnread] = useState({}); // { userId: ketla message vanchya nathi }
  const [online, setOnline] = useState(new Set()); // atyare online users na id
  const [typingFrom, setTypingFrom] = useState(new Set()); // kon kon mane message type kari rahya che
  const isTypingHere = Boolean(selected && typingFrom.has(selected.id)); // khuli chat valo type kare che?
  const typingTimer = useRef(null); // hu type karvanu bandh karu tyare "stop" mokalva
  const typingTo = useRef(null); // hu atyare kone "typing" batavi rahyo chhu
  // ---------- File mokalva nu state ----------
  // pending = mokalva mate pasand kareli file o: [{ id, file, preview, progress, error }]
  const [pending, setPending] = useState([]);
  const pendingRef = useRef([]);
  pendingRef.current = pending;
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState('');
  const [dragging, setDragging] = useState(false); // file chat upar kheñchi ne laavya
  const [lightboxIndex, setLightboxIndex] = useState(null); // kai photo moti khuli che
  const [showMedia, setShowMedia] = useState(false); // jamni baju media panel
  const voice = useVoiceRecorder();
  const [notifPermission, setNotifPermission] = useState(
    'Notification' in window ? Notification.permission : 'unsupported'
  );

  // selected ane users ni latest value socket listener ma joie, etle ref ma pan rakhiye
  const selectedRef = useRef(null);
  selectedRef.current = selected;
  const usersRef = useRef([]);
  usersRef.current = users;

  // ---------- 1) Users list lavo ----------
  // Token expire thay (401) to login screen par pacha
  const handleError = (err) => {
    if (err.status === 401) onLogout();
    else console.error(err);
  };

  // Server list aape: chhelli vaat vala upar, dar user sathe last_message ane unread_count
  const loadUsers = () =>
    apiFetch('/users')
      .then((list) => {
        setUsers(list.filter((u) => u.id !== me.id)); // potane list ma na batavo
        // unread badge DB mathi (refresh pachhi pan sacha). Khuli chat nu 0.
        const open = selectedRef.current?.id;
        setUnread(Object.fromEntries(list.map((u) => [u.id, u.id === open ? 0 : u.unread_count || 0])));
      })
      .catch(handleError);

  // ---------- 2) Socket listeners ----------
  // Room join have server token thi aapo-aap kare che, etle 'join' mokalvani jarur nathi.
  useEffect(() => {
    socket.on('users_changed', loadUsers);

    // ---------- ONLINE / LAST SEEN ----------
    const onOnlineUsers = (ids) => setOnline(new Set(ids));
    const askOnlineUsers = () => socket.emit('get_online_users', onOnlineUsers);
    const onPresence = ({ user_id, online: isOnline, last_seen }) => {
      setOnline((old) => {
        const next = new Set(old);
        if (isOnline) next.add(user_id);
        else next.delete(user_id);
        return next;
      });
      // offline thayo -> ena last_seen list ma ane khuli chat ma update karo
      if (!isOnline) {
        setUsers((old) => old.map((u) => (u.id === user_id ? { ...u, last_seen } : u)));
        setSelected((old) => (old?.id === user_id ? { ...old, last_seen } : old));
        setTyping(user_id, false); // offline thayo etle typing pan bandh
      }
    };

    // ---------- TYPING ----------
    // Samne vala no "typing" stop na aave (tab bandh / net gayu) to 5 sec pachhi aapo-aap hatavo
    const typingTimeouts = {};
    const setTyping = (userId, isTyping) => {
      clearTimeout(typingTimeouts[userId]);
      setTypingFrom((old) => {
        const next = new Set(old);
        if (isTyping) next.add(userId);
        else next.delete(userId);
        return next;
      });
      if (isTyping) typingTimeouts[userId] = setTimeout(() => setTyping(userId, false), 5000);
    };
    const onTyping = ({ user_id, typing }) => setTyping(user_id, typing);
    socket.on('typing', onTyping);

    socket.on('online_users', onOnlineUsers);
    socket.on('presence', onPresence);
    socket.on('connect', askOnlineUsers); // reconnect thay tyare fari list lavo
    if (socket.connected) askOnlineUsers();

    // Koi presence event chuki jaay (tab sleep ma hati, net gayu) to pan list sachi rahe:
    // tab par pacha aavo tyare ane dar 30 second e server pase fari list mango
    const resync = () => {
      if (socket.connected && !document.hidden) {
        askOnlineUsers();
        markSeen(); // chat khuli hoy ane tab par pacha aavya -> message "seen"
      }
    };

    // ---------- MESSAGE STATUS (✓ / ✓✓ / blue ✓✓) ----------
    // Khuli chat na message me joya, evu server ne kaho. Tab chhupi hoy (biji tab ma) to nahi.
    const markSeen = () => {
      const other = selectedRef.current;
      if (other && socket.connected && !document.hidden) socket.emit('mark_seen', { other_id: other.id });
    };
    socket.on('connect', markSeen);

    // Mara mokalela message nu status badlayu (pahonchyo / joyo)
    const onStatus = ({ ids, delivered_at, seen_at }) => {
      const changed = new Set(ids);
      const update = (m) =>
        m && changed.has(m.id)
          ? { ...m, delivered_at: m.delivered_at || delivered_at || null, seen_at: m.seen_at || seen_at || null }
          : m;
      setMessages((old) => old.map(update));
      // sidebar na chhella message ni tick pan
      setUsers((old) => old.map((u) => (changed.has(u.last_message?.id) ? { ...u, last_message: update(u.last_message) } : u)));
    };
    socket.on('messages_status', onStatus);
    document.addEventListener('visibilitychange', resync);
    window.addEventListener('focus', resync);
    const resyncTimer = setInterval(resync, 30000);

    const onReceive = (msg) => {
      if (msg.sender_id !== me.id) setTyping(msg.sender_id, false); // message aavi gayo etle typing bandh

      // Sidebar: e user no chhello message badlo ane ene sauthi upar lavo
      const otherId = msg.sender_id === me.id ? msg.receiver_id : msg.sender_id;
      setUsers((old) => {
        const u = old.find((x) => x.id === otherId);
        if (!u) return old;
        return [{ ...u, last_message: msg }, ...old.filter((x) => x.id !== otherId)];
      });

      const other = selectedRef.current;
      // message fakt tyare j batavo jo e atyare khuli chat no hoy
      const chatIsOpen = other && (msg.sender_id === other.id || msg.receiver_id === other.id);
      if (chatIsOpen) {
        setMessages((old) => [...old, msg]);
        if (msg.sender_id === other.id) markSeen(); // samne vala no message, chat khuli che -> seen
      }

      // ---------- NOTIFICATION ----------
      if (msg.sender_id === me.id) return; // mara potana message ni notification nahi

      // (a) chat khuli nathi -> e user par unread badge vadharo
      if (!chatIsOpen) {
        setUnread((old) => ({ ...old, [msg.sender_id]: (old[msg.sender_id] || 0) + 1 }));
      }

      // (b) chat khuli nathi ATHVA user biji tab/window ma che -> browser popup batavo
      if ((!chatIsOpen || document.hidden) && window.Notification?.permission === 'granted') {
        const sender = usersRef.current.find((u) => u.id === msg.sender_id);
        const n = new Notification(sender ? sender.name : 'Navo message', {
          body: msg.text || (msg.file_name ? `📎 ${msg.file_name}` : ''),
          tag: `chat_${msg.sender_id}`, // ek j user na ghana message hoy to ek j popup update thay
        });
        // popup par click -> aa tab par aavo ane e user ni chat kholo
        n.onclick = () => {
          window.focus();
          if (sender) setSelected(sender);
          n.close();
        };
      }
    };
    socket.on('receive_message', onReceive);

    loadUsers();
    return () => {
      socket.off('users_changed', loadUsers);
      socket.off('typing', onTyping);
      Object.values(typingTimeouts).forEach(clearTimeout);
      socket.off('online_users', onOnlineUsers);
      socket.off('presence', onPresence);
      socket.off('connect', askOnlineUsers);
      document.removeEventListener('visibilitychange', resync);
      window.removeEventListener('focus', resync);
      clearInterval(resyncTimer);
      socket.off('receive_message', onReceive);
      socket.off('connect', markSeen);
      socket.off('messages_status', onStatus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.id]);

  // ---------- Browser tab na title ma total unread batavo: "(3) Chat App" ----------
  useEffect(() => {
    const total = Object.values(unread).reduce((a, b) => a + b, 0);
    document.title = total ? `(${total}) Chat App` : 'Chat App';
  }, [unread]);

  // Browser pase notification ni permission mago (button click par j magvi, e browser no niyam che)
  const askPermission = () => Notification.requestPermission().then(setNotifPermission);

  // ---------- 3) User select karo tyare juna message DB thi lavo ----------
  useEffect(() => {
    if (!selected) return;
    setUnread((old) => ({ ...old, [selected.id]: 0 })); // chat kholi etle unread 0
    // "Hu kon chhu" server token thi jaane che, etle URL ma fakt samne vala nu id
    apiFetch(`/users/messages/${selected.id}`)
      .then((list) => {
        setMessages(list);
        // chat kholi etle samne vala na message "seen" (tab dekhati hoy to j)
        if (!document.hidden) socket.emit('mark_seen', { other_id: selected.id });
      })
      .catch(handleError);
    // biji chat kholi etle: juna user ne "typing" bandh, ane file / photo / panel bandh
    return () => {
      stopTyping();
      clearPending();
      setFileError('');
      setLightboxIndex(null);
      setShowMedia(false);
      voice.cancel();
    };
    // fakt id badlay tyare j chalavo (last_seen update thi message fari na lavvana)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  // navo message aave tyare niche scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTypingHere]);

  // ---------- 4) Typing signal mokalo ----------
  // Type karta hoy tyare ek j vaar "typing: true", ane 1.5 sec kai na lakhe to "typing: false"
  const stopTyping = () => {
    clearTimeout(typingTimer.current);
    if (typingTo.current) {
      socket.emit('typing', { receiver_id: typingTo.current, typing: false });
      typingTo.current = null;
    }
  };

  const onTextChange = (value) => {
    setText(value);
    if (!selected) return;
    if (!value) return stopTyping(); // badhu bhusi nakhyu
    if (typingTo.current !== selected.id) {
      typingTo.current = selected.id;
      socket.emit('typing', { receiver_id: selected.id, typing: true });
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, 1500);
  };

  // ---------- 5) File pasand karo (📎, drag & drop, paste) ----------
  // Photo ni nani preview mate browser URL.createObjectURL aape; kaam pachhi revoke karvu (memory mate)
  const makeItem = (file) => ({
    id: `${Date.now()}-${Math.random()}`,
    file,
    preview: fileKind(file.type) === 'image' ? URL.createObjectURL(file) : null,
    progress: null,
    error: '',
  });
  const revoke = (item) => item.preview && URL.revokeObjectURL(item.preview);

  const addFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length || !selected) return;
    const errors = [];
    const ok = files.filter((f) => {
      if (f.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        errors.push(`${f.name}: ${MAX_FILE_SIZE_MB} MB thi moti`);
        return false;
      }
      return true;
    });
    const room = MAX_FILES - pendingRef.current.length;
    if (ok.length > room) errors.push(`Ek vaar ma ${MAX_FILES} file j mokli shakay`);
    setPending((old) => [...old, ...ok.slice(0, Math.max(room, 0)).map(makeItem)]);
    setFileError(errors.join(' · '));
  };

  const removePending = (id) => {
    setPending((old) => {
      old.filter((it) => it.id === id).forEach(revoke);
      return old.filter((it) => it.id !== id);
    });
  };

  const clearPending = () => {
    pendingRef.current.forEach(revoke);
    setPending([]);
  };

  // Chat bandh thay (logout) tyare preview ni memory chhodo
  useEffect(() => () => pendingRef.current.forEach(revoke), []);

  // Screenshot / copy kareli file Ctrl+V thi
  const onPaste = (e) => {
    if (e.clipboardData?.files?.length) {
      e.preventDefault();
      addFiles(e.clipboardData.files);
    }
  };

  // Drag & drop: file kheñchi ne chat par muko
  const isFileDrag = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');
  const onDragOver = (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    setDragging(true);
  };
  const onDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
  };
  const onDrop = (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  // ---------- 6) Message mokalo (text, file o, ke banne) ----------
  const updateItem = (id, changes) =>
    setPending((old) => old.map((it) => (it.id === id ? { ...it, ...changes } : it)));

  const send = async (e) => {
    e.preventDefault();
    const items = pendingRef.current;
    if ((!text.trim() && !items.length) || !selected || uploading) return;
    const receiverId = selected.id; // upload vachche chat badlay to pan sacha user ne j jaay
    const caption = text;
    setText('');
    setFileError('');
    stopTyping();

    // Text j hoy to sidhu mokalo
    if (!items.length) {
      // sender_id nathi mokalta: server token mathi jaane che ke kone mokalyu
      socket.emit('private_message', { receiver_id: receiverId, text: caption });
      return;
    }

    // File o ek pachhi ek upload karo. Caption pehli file sathe jaay.
    setUploading(true);
    let captionSent = false;
    for (const item of items) {
      updateItem(item.id, { progress: 0, error: '' });
      try {
        const uploaded = await apiUpload('/users/upload', item.file, (p) => updateItem(item.id, { progress: p }));
        socket.emit('private_message', {
          receiver_id: receiverId,
          text: captionSent ? '' : caption,
          file: uploaded,
        });
        captionSent = true;
        removePending(item.id);
      } catch (err) {
        if (err.status === 401) return onLogout();
        updateItem(item.id, { progress: null, error: err.message }); // tray ma rahe, fari mokli shakay
      }
    }
    if (!captionSent) setText(caption); // ek pan file na gai to caption pachhu box ma
    setUploading(false);
  };

  // ---------- 7) Voice message ----------
  const sendVoice = async () => {
    const receiverId = selected.id;
    const file = await voice.stop();
    if (!file) return;
    setUploading(true);
    setFileError('');
    try {
      const uploaded = await apiUpload('/users/upload', file);
      socket.emit('private_message', { receiver_id: receiverId, text: '', file: uploaded });
    } catch (err) {
      if (err.status === 401) return onLogout();
      setFileError(err.message);
    } finally {
      setUploading(false);
    }
  };

  // ---------- 8) Photo moti kholo (lightbox) ----------
  const images = messages.filter((m) => m.file_url && fileKind(m.file_type) === 'image');
  const openImage = (m) => setLightboxIndex(images.findIndex((x) => x.id === m.id));

  // Sidebar ma chhella message nu nanu lakhan
  const previewText = (m) => {
    if (!m) return 'Chat sharu karo';
    if (!m.file_name) return m.text;
    const kind = fileKind(m.file_type);
    const label =
      kind === 'image' ? '📷 Photo'
      : kind === 'video' ? '🎥 Video'
      : kind === 'audio' ? (m.file_name.startsWith('voice-') ? '🎤 Voice message' : '🎵 Audio')
      : `📄 ${m.file_name}`;
    return m.text ? `${label.split(' ')[0]} ${m.text}` : label;
  };

  // Sidebar no samay: aaje -> "04:16 PM", kale -> "Yesterday", aa athvadiye -> "Monday", baki -> tarikh
  const listTime = (t) => {
    const d = new Date(t);
    const now = new Date();
    const days = Math.floor((new Date(now.toDateString()) - new Date(d.toDateString())) / 86400000);
    if (days === 0) return time(d);
    if (days === 1) return 'Yesterday';
    if (days < 7) return d.toLocaleDateString([], { weekday: 'long' });
    return d.toLocaleDateString();
  };

  // "Tisha Kumar" -> "TK", "tisha" -> "T"
  const initials = (name = '') =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');

  const time = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // "last seen today at 10:30" / "last seen yesterday at ..." / "last seen 5/12/2026 at ..."
  const lastSeenText = (t) => {
    if (!t) return 'offline';
    const d = new Date(t);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    let day = d.toLocaleDateString();
    if (d.toDateString() === today.toDateString()) day = 'today';
    else if (d.toDateString() === yesterday.toDateString()) day = 'yesterday';
    return `last seen ${day} at ${time(d)}`;
  };

  return (
    <div className="chat-app">
      {/* Dabi baju: users */}
      <aside className="sidebar">
        <div className="sidebar-head">
          <b>{me.name}</b>
          <button onClick={onLogout}>Logout</button>
        </div>
        {notifPermission === 'default' && (
          <button className="notif-btn" onClick={askPermission}>🔔 Notification chalu karo</button>
        )}
        {users.length === 0 && <p className="hint">Biju koi user nathi. Bija tab ma navu account register karo.</p>}
        {users.map((u) => (
          <div
            key={u.id}
            className={'user' + (selected?.id === u.id ? ' active' : '')}
            onClick={() => setSelected(u)}
          >
            <span className="avatar">
              {u.name[0].toUpperCase()}
              {online.has(u.id) && <span className="online-dot" />}
            </span>{' '}
            <div className="user-info">
              <div className="user-row">
                <span className="user-name">{u.name}</span>
                {u.last_message && (
                  <small className={'user-time' + (unread[u.id] > 0 ? ' unread' : '')}>
                    {listTime(u.last_message.created_at)}
                  </small>
                )}
              </div>
              <div className="user-row">
                {typingFrom.has(u.id) ? (
                  <small className="typing">typing...</small>
                ) : (
                  <small className="user-preview">
                    {u.last_message?.sender_id === me.id && <MessageTicks message={u.last_message} />}
                    <span>{previewText(u.last_message)}</span>
                  </small>
                )}
                {unread[u.id] > 0 && <span className="badge">{unread[u.id]}</span>}
              </div>
            </div>
          </div>
        ))}
      </aside>

      {/* Jamni baju: chat */}
      <main className="chat" onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
        {!selected ? (
          <div className="empty">Chat karva mate dabi baju thi user select karo</div>
        ) : (
          <>
            <div className="chat-head">
              <span className="avatar">{selected.name[0].toUpperCase()}</span>
              <div className="chat-head-info">
                <b>{selected.name}</b>
                {typingFrom.has(selected.id) ? (
                  <small className="status typing">typing...</small>
                ) : (
                  <small className={online.has(selected.id) ? 'status online' : 'status'}>
                    {online.has(selected.id) ? 'online' : lastSeenText(selected.last_seen)}
                  </small>
                )}
              </div>
              <button
                type="button"
                className="media-btn"
                onClick={() => setShowMedia((v) => !v)}
                title="Photo, file ane media"
              >
                📁
              </button>
            </div>
            <div className="messages">
              {messages.map((m) => (
                <div key={m.id} className={'bubble ' + (m.sender_id === me.id ? 'mine' : 'theirs')}>
                  <MessageFile message={m} onOpenImage={openImage} />
                  {m.text && <div className="msg-text">{m.text}</div>}
                  <small className="msg-meta">
                    {time(m.created_at)}
                    {m.sender_id === me.id && <MessageTicks message={m} />}
                  </small>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
            {/* Samne valo type kare che -> chat ni sauthi niche, message box ni upar "● ● ●" */}
            {isTypingHere && (
              <div className="typing-row" aria-live="polite" aria-label={`${selected.name} typing`}>
                <span className="typing-avatar">{initials(selected.name)}</span>
                <span className="typing-dots">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            )}
            <AttachmentTray items={pending} uploading={uploading} onRemove={removePending} />
            {(fileError || voice.error) && <div className="file-error-bar">{fileError || voice.error}</div>}

            <Composer
              text={text}
              onTextChange={onTextChange}
              onPaste={onPaste}
              onSubmit={send}
              onPickFiles={addFiles}
              hasFiles={pending.length > 0}
              uploading={uploading}
              voice={voice}
              onSendVoice={sendVoice}
            />

            {dragging && <div className="drop-overlay">📎 File ahiya chhodo</div>}
          </>
        )}
      </main>

      {selected && showMedia && (
        <MediaPanel user={selected} messages={messages} onOpenImage={openImage} onClose={() => setShowMedia(false)} />
      )}
      {lightboxIndex !== null && images[lightboxIndex] && (
        <Lightbox
          images={images}
          index={lightboxIndex}
          onChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}

export default Chat;
