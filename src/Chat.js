import { useEffect, useRef, useState } from 'react';
import socket from './socket';
import { API } from './Login';

function Chat({ me, onLogout }) {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState(null); // jena sathe chat kari rahya chhiye
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const bottomRef = useRef(null);
  const [unread, setUnread] = useState({}); // { userId: ketla message vanchya nathi }
  const [notifPermission, setNotifPermission] = useState(
    'Notification' in window ? Notification.permission : 'unsupported'
  );

  // selected ane users ni latest value socket listener ma joie, etle ref ma pan rakhiye
  const selectedRef = useRef(null);
  selectedRef.current = selected;
  const usersRef = useRef([]);
  usersRef.current = users;

  // ---------- 1) Users list lavo ----------
  const loadUsers = () =>
    fetch(`${API}/users`)
      .then((r) => r.json())
      .then((list) => setUsers(list.filter((u) => u.id !== me.id))); // potane list ma na batavo

  // ---------- 2) Socket: join + listeners ----------
  useEffect(() => {
    const join = () => socket.emit('join', me.id); // "hu user X chhu" -> server mane room user_X ma muke
    join();
    socket.on('connect', join); // internet jaay ane pachhu aave to fari join
    socket.on('users_changed', loadUsers);

    const onReceive = (msg) => {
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
      socket.off('connect', join);
      socket.off('users_changed', loadUsers);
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
    fetch(`${API}/users/${me.id}/messages/${selected.id}`)
      .then((r) => r.json())
      .then(setMessages);
  }, [selected, me.id]);

  // navo message aave tyare niche scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ---------- 4) Message mokalo ----------
  const send = (e) => {
    e.preventDefault();
    if (!text.trim() || !selected) return;
    socket.emit('private_message', { sender_id: me.id, receiver_id: selected.id, text });
    setText('');
  };

  const time = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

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
        {users.length === 0 && <p className="hint">Biju koi user nathi. Bija tab ma navu naam thi login karo.</p>}
        {users.map((u) => (
          <div
            key={u.id}
            className={'user' + (selected?.id === u.id ? ' active' : '')}
            onClick={() => setSelected(u)}
          >
            <span className="avatar">{u.name[0].toUpperCase()}</span> {u.name}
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
              <span className="avatar">{selected.name[0].toUpperCase()}</span> {selected.name}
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
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Message lakho..." />
              <button type="submit">➤</button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}

export default Chat;
