import { useEffect, useRef, useState } from 'react';
import socket from '../../services/socket';
import { apiFetch, apiUpload } from '../../services/api';
import { DELETE_UNDO_SECONDS, MAX_FILE_SIZE_MB, MAX_FILES } from '../../config';
import { fileKind } from '../../utils/file';
import useVoiceRecorder from '../../hooks/useVoiceRecorder';
import AttachmentTray from '../../components/Chat/AttachmentTray';
import Lightbox from '../../components/Chat/Lightbox';
import MediaPanel from '../../components/Chat/MediaPanel';
import Composer from '../../components/Chat/Composer';
import MessageTicks from '../../components/Chat/MessageTicks';
import CreateGroupModal from '../../components/Chat/CreateGroupModal';
import GroupInfoPanel from '../../components/Chat/GroupInfoPanel';
import MessageItem, { shortText } from '../../components/Chat/MessageItem';
import ForwardModal from '../../components/Chat/ForwardModal';
import DeleteModal from '../../components/Chat/DeleteModal';

// Dar chat ni ek olakh: user 5 -> "u5", group 7 -> "g7" (unread, typing vagere aa key thi)
const chatKey = (type, id) => `${type === 'group' ? 'g' : 'u'}${id}`;

// Sidebar upar na filter
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'read', label: 'Read' },
  { key: 'groups', label: 'Groups' },
];

// Group ma bija na naam alag alag rang ma
const NAME_COLORS = ['#e17076', '#7bc862', '#65aadd', '#a695e7', '#ee7aae', '#6ec9cb', '#faa774', '#3ba55c'];
const nameColor = (id) => NAME_COLORS[id % NAME_COLORS.length];

function Chat({ me, onLogout }) {
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  // selected = khuli chat: { type: 'user' | 'group', id, key, name, ... }
  const [selected, setSelected] = useState(null);
  const [members, setMembers] = useState([]); // khula group na members (+ kone kyan sudhi vanchyu)
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const bottomRef = useRef(null);
  const [filter, setFilter] = useState('all');
  const [unread, setUnread] = useState({}); // { chatKey: ketla message vanchya nathi }
  const [online, setOnline] = useState(new Set()); // atyare online users na id
  const [connected, setConnected] = useState(socket.connected); // server sathe socket jodayelu che?
  // typing = Set of "chatKey|userId" (group ma ek sathe ghana type kari shake)
  const [typing, setTypingState] = useState(new Set());
  const typingTimer = useRef(null); // hu type karvanu bandh karu tyare "stop" mokalva
  const typingTo = useRef(null); // hu atyare kai chat ne "typing" batavi rahyo chhu
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showInfo, setShowInfo] = useState(false); // group info panel
  // ---------- Message par kaam ----------
  const [replyTo, setReplyTo] = useState(null); // kaya message no jawab aapiye chhiye
  const [editing, setEditing] = useState(null); // kayo message sudhariye chhiye
  const [forwardMsg, setForwardMsg] = useState(null); // forward popup
  const [deleteMsg, setDeleteMsg] = useState(null); // delete popup
  const [highlightId, setHighlightId] = useState(null); // reply quote par click -> e message chamke
  // Delete pachhi thodi vaar "Undo": { message (asli copy), forEveryone, secondsLeft }
  const [undoDelete, setUndoDelete] = useState(null);
  const undoRef = useRef(null); // { message, forEveryone, timer, ticker } - timer ane socket mate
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

  // socket listener ma latest value joie, etle ref ma pan rakhiye
  const selectedRef = useRef(null);
  selectedRef.current = selected;
  const usersRef = useRef([]);
  usersRef.current = users;
  const groupsRef = useRef([]);
  groupsRef.current = groups;

  const isGroup = selected?.type === 'group';

  // Aa chat ma atyare kon kon type kare che (user id list)
  const typersIn = (key) =>
    [...typing].filter((t) => t.startsWith(`${key}|`)).map((t) => Number(t.split('|')[1]));
  const typersHere = selected ? typersIn(selected.key) : [];
  const isTypingHere = typersHere.length > 0;

  // ---------- 1) Users ane groups ni list lavo ----------
  // Token expire thay (401) to login screen par pacha
  const handleError = (err) => {
    if (err.status === 401) onLogout();
    else console.error(err);
  };

  // unread badge DB mathi (refresh pachhi pan sacha). Khuli chat nu 0.
  const mergeUnread = (list, type) => {
    const open = selectedRef.current?.key;
    setUnread((old) => {
      const next = { ...old };
      for (const item of list) {
        const key = chatKey(type, item.id);
        next[key] = key === open ? 0 : item.unread_count || 0;
      }
      return next;
    });
  };

  const loadUsers = () =>
    apiFetch('/users')
      .then((list) => {
        const others = list.filter((u) => u.id !== me.id); // potane list ma na batavo
        setUsers(others);
        mergeUnread(others, 'user');
      })
      .catch(handleError);

  const loadGroups = () =>
    apiFetch('/groups')
      .then((list) => {
        setGroups(list);
        mergeUnread(list, 'group');
        // khulo group have list ma nathi (chhodi didho / delete) -> bandh karo
        const open = selectedRef.current;
        if (open?.type === 'group' && !list.some((g) => g.id === open.id)) setSelected(null);
      })
      .catch(handleError);

  // ---------- 2) Socket listeners ----------
  useEffect(() => {
    socket.on('users_changed', loadUsers);
    socket.on('groups_changed', loadGroups);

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
        setSelected((old) => (old?.type === 'user' && old.id === user_id ? { ...old, last_seen } : old));
        setTyping(chatKey('user', user_id), user_id, false); // offline thayo etle typing pan bandh
      }
    };

    // ---------- TYPING ----------
    // Samne vala no "typing" stop na aave (tab bandh / net gayu) to 5 sec pachhi aapo-aap hatavo
    const typingTimeouts = {};
    const setTyping = (key, userId, isTyping) => {
      const id = `${key}|${userId}`;
      clearTimeout(typingTimeouts[id]);
      setTypingState((old) => {
        const next = new Set(old);
        if (isTyping) next.add(id);
        else next.delete(id);
        return next;
      });
      if (isTyping) typingTimeouts[id] = setTimeout(() => setTyping(key, userId, false), 5000);
    };
    // Private: { user_id, typing }, Group: { user_id, group_id, typing }
    const onTyping = ({ user_id, group_id, typing: isTyping }) =>
      setTyping(group_id ? chatKey('group', group_id) : chatKey('user', user_id), user_id, isTyping);
    socket.on('typing', onTyping);

    socket.on('online_users', onOnlineUsers);
    socket.on('presence', onPresence);

    // Connection: tutyu hoy tyare online list juni gani (kadhi nakho), jodaay tyare fari lavo
    const onConnect = () => setConnected(true);
    const onDisconnect = () => {
      setConnected(false);
      setOnline(new Set());
    };
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect', askOnlineUsers); // reconnect thay tyare fari list lavo
    if (socket.connected) askOnlineUsers();

    // ---------- MESSAGE STATUS (✓ / ✓✓ / blue ✓✓) ----------
    // Khuli chat na message me joya, evu server ne kaho. Tab chhupi hoy (biji tab ma) to nahi.
    const markSeen = () => {
      const open = selectedRef.current;
      if (!open || !socket.connected || document.hidden) return;
      if (open.type === 'group') socket.emit('mark_group_read', { group_id: open.id });
      else socket.emit('mark_seen', { other_id: open.id });
    };
    socket.on('connect', markSeen);

    // Koi event chuki jaay (tab sleep ma hati, net gayu) to pan sachu rahe:
    // tab par pacha aavo tyare ane dar 30 second e server pase fari mango
    const resync = () => {
      if (socket.connected && !document.hidden) {
        askOnlineUsers();
        markSeen(); // chat khuli hoy ane tab par pacha aavya -> message "seen"
      }
    };
    document.addEventListener('visibilitychange', resync);
    window.addEventListener('focus', resync);
    const resyncTimer = setInterval(resync, 30000);

    // Mara mokalela private message nu status badlayu (pahonchyo / joyo)
    const onStatus = ({ ids, delivered_at, seen_at }) => {
      const changed = new Set(ids);
      const update = (m) =>
        m && changed.has(m.id)
          ? { ...m, delivered_at: m.delivered_at || delivered_at || null, seen_at: m.seen_at || seen_at || null }
          : m;
      setMessages((old) => old.map(update));
      // sidebar na chhella message ni tick pan
      setUsers((old) =>
        old.map((u) => (changed.has(u.last_message?.id) ? { ...u, last_message: update(u.last_message) } : u))
      );
    };
    socket.on('messages_status', onStatus);

    // Group ma koi e vanchyu -> khula group ma ena "vanchya" aagal vadharo (blue tick mate)
    const onGroupRead = ({ group_id, user_id, last_read_message_id }) => {
      const open = selectedRef.current;
      if (open?.type === 'group' && open.id === group_id) {
        setMembers((old) => old.map((m) => (m.id === user_id ? { ...m, last_read_message_id } : m)));
      }
      if (user_id !== me.id) loadGroups(); // sidebar ni tick
    };
    socket.on('group_read', onGroupRead);

    // Group ma koi aavyu / gayu -> khulo group hoy to members fari lavo
    const onMembersChanged = ({ group_id }) => {
      const open = selectedRef.current;
      if (open?.type === 'group' && open.id === group_id) {
        apiFetch(`/groups/${group_id}/messages`).then((data) => setMembers(data.members)).catch(handleError);
      }
    };
    socket.on('group_members_changed', onMembersChanged);

    const onReceive = (msg) => {
      const inGroup = Boolean(msg.group_id);
      const otherUserId = msg.sender_id === me.id ? msg.receiver_id : msg.sender_id;
      const key = inGroup ? chatKey('group', msg.group_id) : chatKey('user', otherUserId);
      if (msg.sender_id !== me.id) setTyping(key, msg.sender_id, false); // message aavi gayo etle typing bandh

      // Sidebar: e chat no chhello message badlo ane ene sauthi upar lavo
      const moveToTop = (list, id) => {
        const item = list.find((x) => x.id === id);
        return item ? [{ ...item, last_message: msg }, ...list.filter((x) => x.id !== id)] : list;
      };
      if (inGroup) {
        if (!groupsRef.current.some((g) => g.id === msg.group_id)) loadGroups(); // navo group
        setGroups((old) => moveToTop(old, msg.group_id));
      } else {
        setUsers((old) => moveToTop(old, otherUserId));
      }

      // message fakt tyare j batavo jo e atyare khuli chat no hoy
      const chatIsOpen = selectedRef.current?.key === key;
      if (chatIsOpen) {
        setMessages((old) => [...old, msg]);
        if (msg.sender_id !== me.id) markSeen(); // bija no message, chat khuli che -> seen
      }

      // ---------- NOTIFICATION ----------
      if (msg.sender_id === me.id) return; // mara potana message ni notification nahi

      // (a) chat khuli nathi -> e chat par unread badge vadharo
      if (!chatIsOpen) setUnread((old) => ({ ...old, [key]: (old[key] || 0) + 1 }));

      // (b) chat khuli nathi ATHVA user biji tab/window ma che -> browser popup batavo
      if ((!chatIsOpen || document.hidden) && window.Notification?.permission === 'granted') {
        const chat = inGroup
          ? groupsRef.current.find((g) => g.id === msg.group_id)
          : usersRef.current.find((u) => u.id === msg.sender_id);
        const title = inGroup ? `${msg.sender_name} @ ${chat?.name || 'Group'}` : chat?.name || 'Navo message';
        const n = new Notification(title, {
          body: msg.text || (msg.file_name ? `📎 ${msg.file_name}` : ''),
          tag: `chat_${key}`, // ek j chat na ghana message hoy to ek j popup update thay
        });
        // popup par click -> aa tab par aavo ane e chat kholo
        n.onclick = () => {
          window.focus();
          if (chat) setSelected({ ...chat, type: inGroup ? 'group' : 'user', key });
          n.close();
        };
      }
    };
    socket.on('receive_message', onReceive);

    // Message badlayo (reaction / edit / badha mate delete): fakt aavela field badlo
    const onUpdated = ({ id, ...changes }) => {
      setMessages((old) =>
        old.map((m) => {
          if (m.id === id) return { ...m, ...changes };
          // bija message na reply quote ma pan navu lakhan
          if (m.reply_to?.id === id) {
            const r = { ...m.reply_to };
            if ('text' in changes) r.text = changes.text;
            if (changes.deleted_at) Object.assign(r, { deleted: true, text: '', file_name: null, file_type: null });
            return { ...m, reply_to: r };
          }
          return m;
        })
      );
      const patchLast = (list) =>
        list.map((c) => (c.last_message?.id === id ? { ...c, last_message: { ...c.last_message, ...changes } } : c));
      setUsers(patchLast);
      setGroups(patchLast);
    };
    socket.on('message_updated', onUpdated);

    // Koi e MARA message par react karyu -> message jevi j browser notification
    // (chat khuli nathi ATHVA user biji tab/window ma che)
    const onReaction = (r) => {
      const inGroup = Boolean(r.group_id);
      const key = inGroup ? chatKey('group', r.group_id) : chatKey('user', r.user_id);
      const chatIsOpen = selectedRef.current?.key === key;
      if ((chatIsOpen && !document.hidden) || window.Notification?.permission !== 'granted') return;

      const found = inGroup
        ? groupsRef.current.find((g) => g.id === r.group_id)
        : usersRef.current.find((u) => u.id === r.user_id);
      const n = new Notification(inGroup ? `${r.user_name} @ ${found?.name || 'Group'}` : r.user_name, {
        body: `${r.emoji} reacted to: "${shortText(r)}"`,
        tag: `react_${r.message_id}`, // ek j message par fari react kare to e j popup update thay
      });
      // popup par click -> aa tab par aavo ane e chat kholo
      n.onclick = () => {
        window.focus();
        if (found) setSelected({ ...found, type: inGroup ? 'group' : 'user', key });
        n.close();
      };
    };
    socket.on('reaction_added', onReaction);

    // "Mara mate delete" -> list mathi kadho
    const onHidden = ({ id }) => setMessages((old) => old.filter((m) => m.id !== id));
    socket.on('message_hidden', onHidden);

    loadUsers();
    loadGroups();
    return () => {
      socket.off('users_changed', loadUsers);
      socket.off('groups_changed', loadGroups);
      socket.off('typing', onTyping);
      Object.values(typingTimeouts).forEach(clearTimeout);
      socket.off('online_users', onOnlineUsers);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('presence', onPresence);
      socket.off('connect', askOnlineUsers);
      socket.off('connect', markSeen);
      document.removeEventListener('visibilitychange', resync);
      window.removeEventListener('focus', resync);
      clearInterval(resyncTimer);
      socket.off('messages_status', onStatus);
      socket.off('group_read', onGroupRead);
      socket.off('group_members_changed', onMembersChanged);
      socket.off('receive_message', onReceive);
      socket.off('message_updated', onUpdated);
      socket.off('message_hidden', onHidden);
      socket.off('reaction_added', onReaction);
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

  // ---------- 3) Chat kholo tyare juna message DB thi lavo ----------
  useEffect(() => {
    if (!selected) return;
    const { type, id, key } = selected;
    setUnread((old) => ({ ...old, [key]: 0 })); // chat kholi etle unread 0
    setMessages([]);
    setMembers([]);

    if (type === 'group') {
      apiFetch(`/groups/${id}/messages`)
        .then((data) => {
          setMessages(data.messages);
          setMembers(data.members);
          if (!document.hidden) socket.emit('mark_group_read', { group_id: id });
        })
        .catch(handleError);
    } else {
      // "Hu kon chhu" server token thi jaane che, etle URL ma fakt samne vala nu id
      apiFetch(`/users/messages/${id}`)
        .then((list) => {
          setMessages(list);
          // chat kholi etle samne vala na message "seen" (tab dekhati hoy to j)
          if (!document.hidden) socket.emit('mark_seen', { other_id: id });
        })
        .catch(handleError);
    }

    // biji chat kholi etle: "typing" bandh, ane file / photo / panel bandh
    return () => {
      stopTyping();
      clearPending();
      setFileError('');
      setLightboxIndex(null);
      setShowMedia(false);
      setShowInfo(false);
      setReplyTo(null);
      setEditing(null);
      voice.cancel();
      commitDelete(); // biji chat kholi -> baki rahelu delete have j kari do
    };
    // fakt chat badlay tyare j chalavo (last_seen update thi message fari na lavvana)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.key]);

  // navo message aave tyare niche scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTypingHere]);

  // Sidebar ma click -> e chat kholo
  const openChat = (chat) => setSelected(chat);

  // ---------- 4) Typing signal mokalo ----------
  const emitTyping = (chat, isTyping) => {
    if (chat.type === 'group') socket.emit('group_typing', { group_id: chat.id, typing: isTyping });
    else socket.emit('typing', { receiver_id: chat.id, typing: isTyping });
  };

  // Type karta hoy tyare ek j vaar "typing: true", ane 1.5 sec kai na lakhe to "typing: false"
  const stopTyping = () => {
    clearTimeout(typingTimer.current);
    if (typingTo.current) {
      emitTyping(typingTo.current, false);
      typingTo.current = null;
    }
  };

  const onTextChange = (value) => {
    setText(value);
    if (!selected) return;
    if (!value) return stopTyping(); // badhu bhusi nakhyu
    if (typingTo.current?.key !== selected.key) {
      typingTo.current = selected;
      emitTyping(selected, true);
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
  // sender_id nathi mokalta: server token mathi jaane che ke kone mokalyu
  const emitMessage = (chat, payload) => {
    if (chat.type === 'group') socket.emit('group_message', { group_id: chat.id, ...payload });
    else socket.emit('private_message', { receiver_id: chat.id, ...payload });
  };

  const updateItem = (id, changes) =>
    setPending((old) => old.map((it) => (it.id === id ? { ...it, ...changes } : it)));

  const send = async (e) => {
    e.preventDefault();
    if (!selected || uploading) return;

    // Edit chalu hoy to navo message nahi, juno sudharo
    if (editing) {
      const target = editing;
      socket.emit('edit_message', { message_id: target.id, text }, (res) => res?.error && setFileError(res.error));
      setEditing(null);
      setText('');
      stopTyping();
      return;
    }

    const items = pendingRef.current;
    if (!text.trim() && !items.length) return;
    const chat = selected; // upload vachche chat badlay to pan sachi chat ma j jaay
    const caption = text;
    const replyId = replyTo?.id || null;
    setText('');
    setFileError('');
    setReplyTo(null);
    stopTyping();

    // Text j hoy to sidhu mokalo
    if (!items.length) {
      emitMessage(chat, { text: caption, reply_to_id: replyId });
      return;
    }

    // File o ek pachhi ek upload karo. Caption pehli file sathe jaay.
    setUploading(true);
    let captionSent = false;
    for (const item of items) {
      updateItem(item.id, { progress: 0, error: '' });
      try {
        const uploaded = await apiUpload('/users/upload', item.file, (p) => updateItem(item.id, { progress: p }));
        // caption ane reply pehli file sathe j jaay
        emitMessage(chat, { text: captionSent ? '' : caption, file: uploaded, reply_to_id: captionSent ? null : replyId });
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
    const chat = selected;
    const replyId = replyTo?.id || null;
    setReplyTo(null);
    const file = await voice.stop();
    if (!file) return;
    setUploading(true);
    setFileError('');
    try {
      const uploaded = await apiUpload('/users/upload', file);
      emitMessage(chat, { text: '', file: uploaded, reply_to_id: replyId });
    } catch (err) {
      if (err.status === 401) return onLogout();
      setFileError(err.message);
    } finally {
      setUploading(false);
    }
  };

  // ---------- 8) Message par kaam: reply, react, copy, edit, forward, delete ----------
  const startReply = (m) => {
    setEditing(null);
    setReplyTo(m);
  };

  const react = (m, emoji) => socket.emit('react_message', { message_id: m.id, emoji }); // same emoji -> hatay

  const startEdit = (m) => {
    setReplyTo(null);
    clearPending();
    setEditing(m);
    setText(m.text || '');
  };

  const cancelBanner = () => {
    if (editing) setText('');
    setEditing(null);
    setReplyTo(null);
  };

  // Copy: navigator.clipboard fakt localhost/https par chale, IP par juni rit
  const copyText = (m) => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(m.text);
      return;
    }
    const area = document.createElement('textarea');
    area.value = m.text;
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  };

  const forward = (targets) =>
    new Promise((resolve) => {
      socket.emit('forward_message', { message_id: forwardMsg.id, targets }, (res) => {
        if (!res?.error) setForwardMsg(null);
        resolve(res);
      });
    });

  // Delete: turant screen par delete dekhay, pan server ne DELETE_UNDO_SECONDS pachhi j mokalvanu.
  // Vachche "Undo" dabave to message pachho aave ane server ne kai na jaay.
  const commitDelete = () => {
    const pending = undoRef.current;
    if (!pending) return;
    clearTimeout(pending.timer);
    clearInterval(pending.ticker);
    socket.emit('delete_message', { message_id: pending.message.id, for_everyone: pending.forEveryone });
    undoRef.current = null;
    setUndoDelete(null);
  };

  const deleteMessage = (forEveryone) => {
    const message = deleteMsg;
    commitDelete(); // pehla nu koi baki hoy to e pehla puru karo
    if (editing?.id === message.id) cancelBanner();
    setDeleteMsg(null);

    // Screen par turant badlo
    if (forEveryone) {
      const blank = { deleted_at: new Date().toISOString(), text: '', file_url: null, file_name: null, file_type: null, reactions: [], reply_to: null };
      setMessages((old) => old.map((m) => (m.id === message.id ? { ...m, ...blank } : m)));
    } else {
      setMessages((old) => old.filter((m) => m.id !== message.id));
    }

    const pending = { message, forEveryone };
    pending.timer = setTimeout(commitDelete, DELETE_UNDO_SECONDS * 1000);
    pending.ticker = setInterval(
      () => setUndoDelete((u) => (u ? { ...u, secondsLeft: Math.max(u.secondsLeft - 1, 0) } : u)),
      1000
    );
    undoRef.current = pending;
    setUndoDelete({ message, forEveryone, secondsLeft: DELETE_UNDO_SECONDS });
  };

  // Undo: asli message pacho muko (id pramane sachi jagya e)
  const undoDeleteMessage = () => {
    const pending = undoRef.current;
    if (!pending) return;
    clearTimeout(pending.timer);
    clearInterval(pending.ticker);
    const original = pending.message;
    setMessages((old) =>
      old.some((m) => m.id === original.id)
        ? old.map((m) => (m.id === original.id ? original : m))
        : [...old, original].sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || a.id - b.id)
    );
    undoRef.current = null;
    setUndoDelete(null);
  };

  // Tab bandh / logout thay to pan baki rahelu delete mokli do
  useEffect(() => {
    window.addEventListener('beforeunload', commitDelete);
    return () => {
      window.removeEventListener('beforeunload', commitDelete);
      commitDelete();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reply quote par click -> asli message sudhi scroll ane thodi vaar chamkavo
  const jumpTo = (id) => {
    const el = document.getElementById(`msg-${id}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightId(id);
    setTimeout(() => setHighlightId((cur) => (cur === id ? null : cur)), 1600);
  };

  // ---------- 9) Group: banavo / chhodo ----------
  const onGroupCreated = (group) => {
    setShowCreateGroup(false);
    setFilter('all');
    loadGroups();
    openChat({ ...group, type: 'group', key: chatKey('group', group.id), member_count: 0, last_message: null });
  };

  const leaveGroup = async () => {
    try {
      await apiFetch(`/groups/${selected.id}/leave`, { method: 'POST' });
      setSelected(null);
      loadGroups();
    } catch (err) {
      handleError(err);
    }
  };

  // ---------- 10) Photo moti kholo (lightbox) ----------
  const images = messages.filter((m) => m.file_url && fileKind(m.file_type) === 'image');
  const openImage = (m) => setLightboxIndex(images.findIndex((x) => x.id === m.id));

  // ---------- Nana helper ----------
  const time = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Sidebar ma chhella message nu nanu lakhan
  const previewText = (m) => {
    if (!m) return 'Chat sharu karo';
    if (m.deleted_at) return '🚫 Message delete thayo';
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

  // Group member nu naam id thi
  const memberName = (id) => members.find((m) => m.id === id)?.name || usersRef.current.find((u) => u.id === id)?.name || 'Koi';

  // Group ma mara message ni tick: bija BADHA members e joyu hoy to blue ✓✓, nahi to ✓
  const groupTickStatus = (m) => {
    const others = members.filter((x) => x.id !== me.id);
    const seenByAll = others.length > 0 && others.every((x) => (x.last_read_message_id || 0) >= m.id);
    return { seen_at: seenByAll ? m.created_at : null, delivered_at: null };
  };

  // Group typing lakhan: "nir typing..." / "nir, tisha typing..."
  const groupTypingText = (ids) => `${ids.map(memberName).join(', ')} typing...`;

  // ---------- Sidebar ni list: users + groups, chhelli vaat vala upar ----------
  const chats = [
    ...users.map((u) => ({ ...u, type: 'user', key: chatKey('user', u.id) })),
    ...groups.map((g) => ({ ...g, type: 'group', key: chatKey('group', g.id) })),
  ].sort((a, b) => {
    const ta = a.last_message ? new Date(a.last_message.created_at).getTime() : 0;
    const tb = b.last_message ? new Date(b.last_message.created_at).getTime() : 0;
    return tb - ta || a.name.localeCompare(b.name);
  });

  const unreadChats = chats.filter((c) => unread[c.key] > 0).length;
  const shownChats = chats.filter((c) => {
    if (filter === 'unread') return unread[c.key] > 0;
    if (filter === 'read') return c.last_message && !(unread[c.key] > 0);
    if (filter === 'groups') return c.type === 'group';
    return true;
  });
  const emptyText = {
    all: 'Biju koi user nathi. Bija tab ma navu account register karo.',
    unread: 'Badha message vanchai gaya 🎉',
    read: 'Haju koi vanchayeli chat nathi',
    groups: 'Haju koi group nathi. Upar "+ Group" thi banavo.',
  }[filter];

  // Sidebar na ek chat ni biji line (preview)
  const renderPreview = (c) => {
    const typers = typersIn(c.key);
    if (typers.length) {
      return (
        <small className="typing">{c.type === 'group' ? groupTypingText(typers) : 'typing...'}</small>
      );
    }
    const m = c.last_message;
    const mine = m?.sender_id === me.id;
    let ticks = null;
    if (mine && c.type === 'user') ticks = <MessageTicks message={m} />;
    if (mine && c.type === 'group') {
      const seen = c.others_min_read !== null && c.others_min_read >= m.id;
      ticks = <MessageTicks message={{ seen_at: seen ? m.created_at : null }} />;
    }
    const who = c.type === 'group' && m && !mine ? `${m.sender_name}: ` : '';
    return (
      <small className="user-preview">
        {ticks}
        <span>
          {who}
          {previewText(m)}
        </span>
      </small>
    );
  };

  return (
    <div className="chat-app">
      {/* Dabi baju: chats */}
      <aside className="sidebar">
        <div className="sidebar-head">
          <b>{me.name}</b>
          <div className="sidebar-actions">
            <button className="new-group-btn" onClick={() => setShowCreateGroup(true)} title="Navo group banavo">
              + Group
            </button>
            <button onClick={onLogout}>Logout</button>
          </div>
        </div>

        {!connected && (
          <div className="conn-bar" role="status">
            <span className="conn-dot" /> Server sathe connection nathi. Fari jodai rahyu chhe...
          </div>
        )}

        <div className="chat-filters">
          {FILTERS.map((f) => (
            <button key={f.key} className={filter === f.key ? 'active' : ''} onClick={() => setFilter(f.key)}>
              {f.label}
              {f.key === 'unread' && unreadChats > 0 && <span className="filter-count">{unreadChats}</span>}
            </button>
          ))}
        </div>

        {notifPermission === 'default' && (
          <button className="notif-btn" onClick={askPermission}>🔔 Notification chalu karo</button>
        )}

        <div className="chat-list">
          {shownChats.length === 0 && <p className="hint">{emptyText}</p>}
          {shownChats.map((c) => (
            <div
              key={c.key}
              className={'user' + (selected?.key === c.key ? ' active' : '')}
              onClick={() => openChat(c)}
            >
              {c.type === 'group' ? (
                <span className="avatar group">{initials(c.name)}</span>
              ) : (
                <span className="avatar">
                  {c.name[0].toUpperCase()}
                  {online.has(c.id) && <span className="online-dot" />}
                </span>
              )}
              <div className="user-info">
                <div className="user-row">
                  <span className="user-name">{c.name}</span>
                  {c.last_message && (
                    <small className={'user-time' + (unread[c.key] > 0 ? ' unread' : '')}>
                      {listTime(c.last_message.created_at)}
                    </small>
                  )}
                </div>
                <div className="user-row">
                  {renderPreview(c)}
                  {unread[c.key] > 0 && <span className="badge">{unread[c.key]}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Jamni baju: chat */}
      <main className="chat" onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
        {!selected ? (
          <div className="empty">Chat karva mate dabi baju thi user ke group select karo</div>
        ) : (
          <>
            <div className="chat-head">
              {isGroup ? (
                <span className="avatar group">{initials(selected.name)}</span>
              ) : (
                <span className="avatar">{selected.name[0].toUpperCase()}</span>
              )}
              <div
                className={'chat-head-info' + (isGroup ? ' clickable' : '')}
                onClick={isGroup ? () => setShowInfo((v) => !v) : undefined}
              >
                <b>{selected.name}</b>
                {isTypingHere ? (
                  <small className="status typing">{isGroup ? groupTypingText(typersHere) : 'typing...'}</small>
                ) : isGroup ? (
                  <small className="status">
                    {members.map((m) => (m.id === me.id ? 'You' : m.name)).join(', ') || 'Group'}
                  </small>
                ) : (
                  <small className={online.has(selected.id) ? 'status online' : 'status'}>
                    {online.has(selected.id) ? 'online' : lastSeenText(selected.last_seen)}
                  </small>
                )}
              </div>
              <div className="chat-head-actions">
                {isGroup && (
                  <button
                    type="button"
                    className="media-btn"
                    onClick={() => {
                      setShowMedia(false);
                      setShowInfo((v) => !v);
                    }}
                    title="Group info"
                  >
                    👥
                  </button>
                )}
                <button
                  type="button"
                  className="media-btn"
                  onClick={() => {
                    setShowInfo(false);
                    setShowMedia((v) => !v);
                  }}
                  title="Photo, file ane media"
                >
                  📁
                </button>
              </div>
            </div>

            <div className="messages">
              {messages.map((m, i) => {
                const mine = m.sender_id === me.id;
                return (
                  <MessageItem
                    key={m.id}
                    message={m}
                    mine={mine}
                    me={me}
                    // group ma bija na message upar naam (ek j vyakti na lagatar message ma ek j vaar)
                    showName={isGroup && !mine && messages[i - 1]?.sender_id !== m.sender_id}
                    nameColor={nameColor(m.sender_id)}
                    ticks={<MessageTicks message={isGroup ? groupTickStatus(m) : m} />}
                    highlighted={highlightId === m.id}
                    nameOf={memberName}
                    onOpenImage={openImage}
                    onJumpTo={jumpTo}
                    onReply={startReply}
                    onReact={react}
                    onEdit={startEdit}
                    onForward={setForwardMsg}
                    onDelete={setDeleteMsg}
                    onCopy={copyText}
                  />
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Koi type kare che -> chat ni sauthi niche, message box ni upar */}
            {isTypingHere && (
              <div
                className="typing-row"
                aria-live="polite"
                aria-label={isGroup ? groupTypingText(typersHere) : `${selected.name} typing`}
              >
                <span className="typing-avatar">{initials(isGroup ? memberName(typersHere[0]) : selected.name)}</span>
                <span className="typing-dots">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            )}
            <AttachmentTray items={pending} uploading={uploading} onRemove={removePending} />
            {(fileError || voice.error) && <div className="file-error-bar">{fileError || voice.error}</div>}
            {undoDelete && (
              <div className="undo-bar" role="status">
                <span>
                  🗑️ Message delete thayo{undoDelete.forEveryone ? ' (badha mate)' : ''}
                </span>
                <button type="button" onClick={undoDeleteMessage}>
                  Undo ({undoDelete.secondsLeft})
                </button>
              </div>
            )}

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
              editing={Boolean(editing)}
              onEscape={cancelBanner}
              banner={
                editing || replyTo ? (
                  <div className={'compose-banner' + (editing ? ' edit' : '')}>
                    <div>
                      <b>
                        {editing
                          ? '✏️ Message sudharo'
                          : `↩ ${replyTo.sender_id === me.id ? 'Tamara' : replyTo.sender_name || memberName(replyTo.sender_id)} message no jawab`}
                      </b>
                      <span>{shortText(editing || replyTo)}</span>
                    </div>
                    <button type="button" onClick={cancelBanner} title="Cancel (Esc)">✕</button>
                  </div>
                ) : null
              }
            />

            {dragging && <div className="drop-overlay">📎 File ahiya chhodo</div>}
          </>
        )}
      </main>

      {selected && showMedia && (
        <MediaPanel user={selected} messages={messages} onOpenImage={openImage} onClose={() => setShowMedia(false)} />
      )}
      {isGroup && showInfo && (
        <GroupInfoPanel
          group={selected}
          members={members}
          me={me}
          online={online}
          onClose={() => setShowInfo(false)}
          onLeave={leaveGroup}
        />
      )}
      {lightboxIndex !== null && images[lightboxIndex] && (
        <Lightbox
          images={images}
          index={lightboxIndex}
          onChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
      {forwardMsg && (
        <ForwardModal message={forwardMsg} chats={chats} onClose={() => setForwardMsg(null)} onSend={forward} />
      )}
      {deleteMsg && (
        <DeleteModal
          message={deleteMsg}
          mine={deleteMsg.sender_id === me.id}
          onClose={() => setDeleteMsg(null)}
          onDelete={deleteMessage}
        />
      )}
      {showCreateGroup && (
        <CreateGroupModal users={users} onClose={() => setShowCreateGroup(false)} onCreated={onGroupCreated} />
      )}
    </div>
  );
}

export default Chat;
