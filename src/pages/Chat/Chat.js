import { useEffect, useRef, useState } from 'react';
import socket from '../../services/socket';
import { apiFetch } from '../../services/api';

function Chat({ me, onLogout }) {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState(null); // jena sathe chat kari rahya chhiye
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const bottomRef = useRef(null);
  const [unread, setUnread] = useState({}); // { userId: ketla message vanchya nathi }
  const [online, setOnline] = useState(new Set()); // atyare online users na id
  const [typingFrom, setTypingFrom] = useState(new Set()); // kon kon mane message type kari rahya che
  const typingTimer = useRef(null); // hu type karvanu bandh karu tyare "stop" mokalva
  const typingTo = useRef(null); // hu atyare kone "typing" batavi rahyo chhu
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

  const loadUsers = () =>
    apiFetch('/users')
      .then((list) => setUsers(list.filter((u) => u.id !== me.id))) // potane list ma na batavo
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

    const onReceive = (msg) => {
      if (msg.sender_id !== me.id) setTyping(msg.sender_id, false); // message aavi gayo etle typing bandh
      const other = selectedRef.current;
      // message fakt tyare j batavo jo e atyare khuli chat no hoy
      const chatIsOpen = other && (msg.sender_id === other.id || msg.receiver_id === other.id);
      if (chatIsOpen) {
        setMessages((old) => [...old, msg]);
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
          body: msg.text,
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
      socket.off('receive_message', onReceive);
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
      .then(setMessages)
      .catch(handleError);
    // biji chat kholi etle juna user ne "typing" bandh no signal
    return () => stopTyping();
    // fakt id badlay tyare j chalavo (last_seen update thi message fari na lavvana)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  // navo message aave tyare niche scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ---------- 4) Typing signal mokalo ----------
  // Type karta hoy tyare ek j vaar "typing: true", ane 1.5 sec kai na lakhe to "typing: false"
  const stopTyping = () => {
    clearTimeout(typingTimer.current);
    if (typingTo.current) {
      socket.emit('typing', { receiver_id: typingTo.current, typing: false });
      typingTo.current = null;
    }
  };

  const onTextChange = (e) => {
    setText(e.target.value);
    if (!selected) return;
    if (!e.target.value) return stopTyping(); // badhu bhusi nakhyu
    if (typingTo.current !== selected.id) {
      typingTo.current = selected.id;
      socket.emit('typing', { receiver_id: selected.id, typing: true });
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, 1500);
  };

  // ---------- 5) Message mokalo ----------
  const send = (e) => {
    e.preventDefault();
    if (!text.trim() || !selected) return;
    // sender_id nathi mokalta: server token mathi jaane che ke kone mokalyu
    socket.emit('private_message', { receiver_id: selected.id, text });
    setText('');
    stopTyping();
  };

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
              {u.name}
              {typingFrom.has(u.id) && <small className="typing">typing...</small>}
            </div>
            {unread[u.id] > 0 && <span className="badge">{unread[u.id]}</span>}
          </div>
        ))}
      </aside>

      {/* Jamni baju: chat */}
      <main className="chat">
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
            </div>
            <div className="messages">
              {messages.map((m) => (
                <div key={m.id} className={'bubble ' + (m.sender_id === me.id ? 'mine' : 'theirs')}>
                  {m.text}
                  <small>{time(m.created_at)}</small>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
            <form className="input-bar" onSubmit={send}>
              <input value={text} onChange={onTextChange} placeholder="Message lakho..." />
              <button type="submit">➤</button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}

export default Chat;
