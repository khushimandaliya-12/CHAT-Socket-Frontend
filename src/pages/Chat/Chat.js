import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import socket from '../../services/socket';
import { apiFetch, apiUpload, apiBlob } from '../../services/api';
import { MAX_FILE_SIZE_MB, MAX_FILES } from '../../config';
import { fileUrl, fileKind } from '../../utils/file';
import useVoiceRecorder from '../../hooks/useVoiceRecorder';
import useMessageDelete from '../../hooks/useMessageDelete';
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
import Avatar from '../../components/Chat/Avatar';
import ChatSearchBar from '../../components/Chat/ChatSearchBar';
import PinnedBar from '../../components/Chat/PinnedBar';
import MessageInfoModal from '../../components/Chat/MessageInfoModal';
import StarredPanel from '../../components/Chat/StarredPanel';
import ProfileModal from '../../components/Chat/ProfileModal';
import UserInfoPanel from '../../components/Chat/UserInfoPanel';
import ChatMenu from '../../components/Chat/ChatMenu';
import ChatThemeModal from '../../components/Chat/ChatThemeModal';
import DisappearingModal from '../../components/Chat/DisappearingModal';
import ScheduleModal from '../../components/Chat/ScheduleModal';
import ScheduledListModal from '../../components/Chat/ScheduledListModal';
import PollModal from '../../components/Chat/PollModal';
import ChecklistModal from '../../components/Chat/ChecklistModal';
import RemindModal from '../../components/Chat/RemindModal';
import PinModal from '../../components/Chat/PinModal';
import LockedChatsRow from '../../components/Chat/LockedChatsRow';
import ViewOnceViewer from '../../components/Chat/ViewOnceViewer';
import EffectOverlay from '../../components/Chat/EffectOverlay';
import EventModal from '../../components/Chat/EventModal';
import StatusModal from '../../components/Chat/StatusModal';
import DoodleModal from '../../components/Chat/DoodleModal';
import ReportModal from '../../components/Chat/ReportModal';
import { activeStatus, statusLabel } from '../../utils/status';
import { firstTimeToday, isBirthdayToday } from '../../utils/birthday';
import { autoEffect, reducedMotion } from '../../utils/effects';
import { timerLabel } from '../../utils/disappearing';
import { loadWallpapers, saveWallpapers } from '../../utils/wallpaper';
import { SearchIcon, BackIcon, TrashIcon } from '../../components/Chat/Icons';
import { mediaKindOf, mediaLabel } from '../../utils/media';
import useCall from '../../hooks/useCall';
import {
  askNotificationPermission,
  closeNotifications,
  enablePush,
  notificationPermission,
  onNotificationAction,
  showNotification,
  takeLink,
} from '../../services/notifications';
import { withNickname } from '../../utils/contacts';
import { chosenSound, playSound } from '../../utils/tones';
import SoundModal from '../../components/Chat/SoundModal';
import RequestsPanel from '../../components/Chat/RequestsPanel';
import SearchResults from '../../components/Chat/SearchResults';
import useContacts from '../../hooks/useContacts';
import useCallMessages from '../../hooks/useCallMessages';
import useTogether from '../../hooks/useTogether';
import TogetherInvite from '../../components/Together/TogetherInvite';
import TogetherScreen from '../../components/Together/TogetherScreen';
import { useDrafts } from '../../hooks/useDrafts';
import { useInstall } from '../../services/install';
import { chatToText, downloadText, exportFileName } from '../../utils/exportChat';
import { keepFocusOnPhone } from '../../utils/keyboard';
import useBackClose from '../../hooks/useBackClose';
import useLockedRow from '../../hooks/useLockedRow';
import useGroupCall from '../../hooks/useGroupCall';
import useKeepBottom from '../../hooks/useKeepBottom';
import useKeyboardView from '../../hooks/useKeyboardView';
import GroupCallScreen from '../../components/Chat/GroupCallScreen';
import CallHistoryPanel from '../../components/Chat/CallHistoryPanel';
import SecurityModal from '../../components/Chat/SecurityModal';
import CallScreen from '../../components/Chat/CallScreen';
import { PhoneIcon, VideoIcon } from '../../components/Chat/Icons';

// Dar chat ni ek olakh: user 5 -> "u5", group 7 -> "g7" (unread, typing vagere aa key thi)
const chatKey = (type, id) => `${type === 'group' ? 'g' : 'u'}${id}`;

// Sidebar upar na filter
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'read', label: 'Read' },
  { key: 'groups', label: 'Groups' },
];

// "@naam" shodhva (pachhi akshar/ank na hoy, etle "@nir" "@nirav" ma na male)
const mentionRe = (name) => new RegExp(`@${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}_])`, 'iu');

// Rang ni themes (CSS ma body.theme-... ). ⋮ menu ma nana gol thi badlay.
const THEMES = [
  { key: 'midnight', name: 'Midnight', brand: '#4f7cff', side: '#12151f' },
  { key: 'ocean', name: 'Ocean', brand: '#0891b2', side: '#0b2a33' },
  { key: 'sunset', name: 'Sunset', brand: '#ea5a3c', side: '#fff6ef' },
  { key: 'royal', name: 'Royal', brand: '#1e3a8a', side: '#0b1a3a' },
  { key: 'mono', name: 'Mono', brand: '#18181b', side: '#fafafa' },
  { key: 'cherry', name: 'Cherry', brand: '#e11d48', side: '#1c1917' },
];
const DEFAULT_THEME = 'midnight';

// Group ma bija na naam alag alag rang ma
const NAME_COLORS = ['#e17076', '#7bc862', '#65aadd', '#a695e7', '#ee7aae', '#6ec9cb', '#faa774', '#3ba55c'];
const nameColor = (id) => NAME_COLORS[id % NAME_COLORS.length];

function Chat({ me, onLogout, onSession, onOpenAdmin }) {
  const [users, setUsers] = useState([]); // mara contact + group na sathi (contact: false)
  const [groups, setGroups] = useState([]);
  // selected = khuli chat: { type: 'user' | 'group', id, key, name, ... }
  const [selected, setSelected] = useState(null);
  const [members, setMembers] = useState([]); // khula group na members (+ kone kyan sudhi vanchyu)
  const [messages, setMessages] = useState([]);
  const { drafts, setDraft } = useDrafts(me.id); // dar chat nu adhuru lakhan
  const [editText, setEditText] = useState(''); // edit thata message nu lakhan (draft ne na adke)
  const installApp = useInstall(); // null = install nu button na batavo
  useKeyboardView(); // iPhone: keyboard khule to pan header sthir
  const keepBottomRef = useKeepBottom(); // keyboard khule to pan chhello message dekhay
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
  // ---------- Chat request + sidebar search ----------
  const contactsApi = useContacts();
  const [showRequests, setShowRequests] = useState(false);
  const [listSearch, setListSearch] = useState('');
  const [showInfo, setShowInfo] = useState(false); // jamni baju info panel (group info / contact info)
  // ---------- Profile / setting ----------
  const [profile, setProfile] = useState(null); // mari profile { name, avatar_url, about }
  const [showProfile, setShowProfile] = useState(false);
  const [showStarred, setShowStarred] = useState(false);
  const [showCalls, setShowCalls] = useState(false); // call history ni yaadi
  const [soundsFor, setSoundsFor] = useState(null); // 🎵 sound popup: 'app' athva 'chat' (khuli chat)
  const [showSecurity, setShowSecurity] = useState(false); // password badlo / badhe thi logout
  const [showArchived, setShowArchived] = useState(false); // archived chat ni list
  const [menuOpen, setMenuOpen] = useState(false); // sidebar upar "⋮" menu
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');
  const [colorTheme, setColorTheme] = useState(() => localStorage.getItem('colorTheme') || DEFAULT_THEME);
  const [wallpapers, setWallpapers] = useState(loadWallpapers); // dar chat no wallpaper { chatKey: key }
  const [showChatTheme, setShowChatTheme] = useState(false);
  const [showDisappearing, setShowDisappearing] = useState(false); // disappearing messages timer popup
  // ---------- Scheduled messages / poll ----------
  const [scheduled, setScheduled] = useState([]); // khuli chat na mara baki scheduled message
  const [showSchedule, setShowSchedule] = useState(false); // "kyare mokalvu?" popup
  const [showScheduledList, setShowScheduledList] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
  const [showChecklistModal, setShowChecklistModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showStatus, setShowStatus] = useState(false); // 😊 "Set status" popup
  const [showDoodle, setShowDoodle] = useState(false); // ✏️ doodle popup
  const [reportMsg, setReportMsg] = useState(null); // 🚩 kaya message no report
  const [announcement, setAnnouncement] = useState(null); // 📢 admin ni patti { id, text, level }
  // Je patti me ✕ kari e fari na dekhay (id yaad)
  const [hiddenAnnouncement, setHiddenAnnouncement] = useState(
    () => Number(localStorage.getItem('hiddenAnnouncement')) || 0,
  );
  const [birthdayToast, setBirthdayToast] = useState(null); // 🎂 aaje kona birthday: { users, mine }
  // ---------- Silent / view once / reminder / chat lock ----------
  const [silent, setSilent] = useState(false); // 🤫 chalu: aa chat ma have na message notification vagar
  const [viewOnceUrl, setViewOnceUrl] = useState(null); // khuli view once photo (blob URL)
  const [remindMsg, setRemindMsg] = useState(null); // "Remind me" popup kaya message mate
  const [reminderToast, setReminderToast] = useState(null); // samay thayo: { message, chat }
  const [hasLockPin, setHasLockPin] = useState(false); // chat lock PIN banavelo che?
  const [pinPrompt, setPinPrompt] = useState(null); // PIN popup: { mode, title, note?, submitLabel?, onSubmit }
  const [showLocked, setShowLocked] = useState(false); // locked chats ni yaadi (PIN pachhi)
  // ---------- 🎉 Message effect ----------
  const [effect, setEffect] = useState(null); // have pachhi na message sathe kayu effect (✨ menu)
  const [playingEffect, setPlayingEffect] = useState(null); // atyare chaltu animation: { id, effect }
  // "Ochhu animation" setting chalu hoy to nahi. id = e j effect fari aave to pan fari chale
  const playEffect = (name) => name && !reducedMotion() && setPlayingEffect({ id: Date.now(), effect: name });
  // ---------- Chat ma search ----------
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchIndex, setSearchIndex] = useState(0);
  const [infoMsg, setInfoMsg] = useState(null); // Message info popup
  const pendingJump = useRef(null); // starred mathi chat kholi -> message load thay pachhi tya jao
  // ---------- Message par kaam ----------
  const [replyTo, setReplyTo] = useState(null); // kaya message no jawab aapiye chhiye
  const [editing, setEditing] = useState(null); // kayo message sudhariye chhiye
  const text = editing ? editText : drafts[selected?.key] || ''; // message box nu lakhan
  const [forwardMsg, setForwardMsg] = useState(null); // forward popup
  const [deleteTargets, setDeleteTargets] = useState(null); // delete popup: [message, ...]
  const [selectedIds, setSelectedIds] = useState(null); // ghana message pasand: Set(id) | null (selection bandh)
  const [highlightId, setHighlightId] = useState(null); // reply quote par click -> e message chamke
  // ---------- File mokalva nu state ----------
  // pending = mokalva mate pasand kareli file o: [{ id, file, preview, progress, error }]
  const [pending, setPending] = useState([]);
  const pendingRef = useRef([]);
  pendingRef.current = pending;
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState('');

  // ---------- Voice / video call ----------
  // Call no nano sandesh ("Missed call", "Call declined"...) - koi chat khuli na hoy to pan dekhay
  const [callNotice, setCallNotice] = useState('');
  const noticeTimer = useRef(null);
  const showCallNotice = useCallback((text, icon = '📞') => {
    setCallNotice(`${icon} ${text}`);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setCallNotice(''), 4000);
  }, []);
  // 1-to-1 ane group call ek sathe nahi: ek chalu hoy to biji "busy"
  const groupCallRef = useRef(null);
  // Kai chat nu kayu sound (niche set thay). Locked chat nu alag sound nahi, nahi to awaaj thi khabar pade ke kon che.
  const soundForRef = useRef(null);
  const ringTone = (chat, type) => soundForRef.current(type === 'video' ? 'video_sound' : 'voice_sound', chat);
  const callApi = useCall({ onError: showCallNotice, busy: Boolean(groupCallRef.current?.inCall), ringTone });
  const groupCallApi = useGroupCall({ onError: showCallNotice, busy: Boolean(callApi.call), ringTone });
  groupCallRef.current = groupCallApi;
  const inAnyCall = Boolean(callApi.call) || groupCallApi.inCall;
  const callMessages = useCallMessages({ name: me.name, photo: profile?.avatar_url }); // call ni moti screen upar dekhata message
  // ---------- 🎨 Saathe doro / 📺 saathe juo ----------
  const showTogetherNotice = useCallback((text) => showCallNotice(text, '✨'), [showCallNotice]);
  const together = useTogether({ onNotice: showTogetherNotice });
  const [dragging, setDragging] = useState(false); // file chat upar kheñchi ne laavya
  const [lightboxIndex, setLightboxIndex] = useState(null); // kai photo moti khuli che

  const [showMedia, setShowMedia] = useState(false); // jamni baju media panel
  const voice = useVoiceRecorder();
  const [notifPermission, setNotifPermission] = useState(notificationPermission);
  const link = useRef(undefined); // notification par tap thi app khuli: { chat } ke { page } kholvu

  // socket listener ma latest value joie, etle ref ma pan rakhiye
  const selectedRef = useRef(null);
  selectedRef.current = selected;
  const usersRef = useRef([]);
  usersRef.current = users;
  const groupsRef = useRef([]);
  groupsRef.current = groups;
  // Koi nu naam: me rakhelu (nickname) -> server nu -> khula group na member
  const nameOf = (id, fallback) =>
    usersRef.current.find((u) => u.id === id)?.name || fallback || members.find((m) => m.id === id)?.name || 'Someone';
  soundForRef.current = (field, { type, id }) => {
    const chat = (type === 'group' ? groups : users).find((c) => c.id === id);
    return chosenSound(field, chat?.locked ? null : chat, profile);
  };
  const messagesRef = useRef([]);
  messagesRef.current = messages;
  const loadChatRef = useRef(null); // socket listener mathi taju loadChat bolavva

  const isGroup = selected?.type === 'group';

  // Aa chat ma atyare kon kon type kare che (user id list)
  const typersIn = (key) => [...typing].filter((t) => t.startsWith(`${key}|`)).map((t) => Number(t.split('|')[1]));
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
        next[key] = key === open || item.hidden ? 0 : item.unread_count || 0;
      }
      return next;
    });
  };

  const loadUsers = () =>
    apiFetch('/users')
      .then((list) => {
        const others = list.filter((u) => u.id !== me.id).map(withNickname); // potane list ma na batavo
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
    const loadProfile = () =>
      apiFetch('/users/me')
        .then(setProfile)
        .catch(() => {});
    socket.on('users_changed', loadProfile);
    socket.on('groups_changed', loadGroups);
    socket.on('groups_changed', loadUsers); // group ma nava sathi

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
    // Pehli vaar sivay jyare pan fari jodaay: vachche chukela message / list fari lavo (refresh vagar)
    let wasConnected = socket.connected;
    const onConnect = () => {
      setConnected(true);
      if (wasConnected) {
        loadUsers();
        loadGroups();
        if (selectedRef.current) loadChatRef.current?.(selectedRef.current);
      }
      wasConnected = true;
    };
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
        old.map((u) => (changed.has(u.last_message?.id) ? { ...u, last_message: update(u.last_message) } : u)),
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
        apiFetch(`/groups/${group_id}/messages`)
          .then((data) => setMembers(data.members))
          .catch(handleError);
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
        return item ? [{ ...item, last_message: msg, hidden: false }, ...list.filter((x) => x.id !== id)] : list;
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
        // maro kamchalau (🕓) message hoy to ene j badlo, nahi to umero; ek j message be vaar nahi
        setMessages((old) => {
          if (old.some((m) => m.id === msg.id)) return old;
          if (msg.client_id && old.some((m) => m.client_id === msg.client_id && m.temp)) {
            return old.map((m) => (m.client_id === msg.client_id && m.temp ? msg : m));
          }
          return [...old, msg];
        });
        if (msg.sender_id !== me.id) markSeen(); // bija no message, chat khuli che -> seen
        if (msg.effect && msg.sender_id !== me.id && !document.hidden) playEffect(msg.effect); // 🎉
      }

      // ---------- NOTIFICATION ----------
      if (msg.sender_id === me.id) return; // mara potana message ni notification nahi

      // (a) chat khuli nathi -> e chat par unread badge vadharo
      if (!chatIsOpen) setUnread((old) => ({ ...old, [key]: (old[key] || 0) + 1 }));

      // (b) chat khuli nathi ATHVA user biji tab/window ma che -> browser popup batavo
      //     Mute kareli chat ma nahi, pan group ma MANE @mention karyo hoy to mute hoy to pan aave
      const chat = inGroup
        ? groupsRef.current.find((g) => g.id === msg.group_id)
        : usersRef.current.find((u) => u.id === msg.sender_id);
      const mentionsMe = inGroup && mentionRe(me.name).test(msg.text || '');
      if ((chat?.muted && !mentionsMe) || msg.silent) return; // mute chat ke 🤫 silent message: popup / sound nahi
      const senderName = nameOf(msg.sender_id, msg.sender_name);
      const chatRef = inGroup ? { type: 'group', id: msg.group_id } : { type: 'user', id: msg.sender_id };
      playSound(
        'message_sound',
        soundForRef.current('message_sound', chatRef),
      );
      // Call ni moti screen khuli che: popup ne badle e screen upar j batavo (pachhal chat khuli hoy to pan)
      const shownOnCall = callMessages.show(
        chat?.locked
          ? { id: msg.id, title: 'Locked chat', text: '🔒 New message', locked: true }
          : {
              id: msg.id,
              chat: chatRef,
              title: inGroup ? `${senderName} @ ${chat?.name || 'Group'}` : senderName,
              name: senderName,
              photo: usersRef.current.find((u) => u.id === msg.sender_id)?.avatar_url,
              replyTo: inGroup ? chat?.name || 'Group' : senderName,
              text: shortText(msg),
            },
      );
      if (shownOnCall) return;
      if (!chatIsOpen || document.hidden) {
        // Locked chat: kon / shu e popup ma pan nahi
        if (chat?.locked) {
          showNotification({
            title: '🔒 New message',
            body: 'Tap to open',
            tag: 'locked_chats',
            data: { chat: chatRef }, // popup ma dekhatu nathi, fakt tap mate
            alsoPushed: true,
            hasSound: true,
          });
          return;
        }
        const title = inGroup
          ? `${senderName} ${mentionsMe ? 'mentioned you' : ''} @ ${chat?.name || 'Group'}`.replace('  ', ' ')
          : chat?.name || 'New message';
        showNotification({
          title,
          body:
            msg.text || (mediaKindOf(msg) ? mediaLabel(mediaKindOf(msg)) : msg.file_name ? `📎 ${msg.file_name}` : ''),
          tag: inGroup ? `chat_group_${msg.group_id}` : `chat_user_${msg.sender_id}`, // ek j chat no ek j popup
          person: personOf(msg.sender_id, senderName),
          canReply: true,
          data: { chat: chatRef },
          alsoPushed: true,
          hasSound: true,
        });
      }
    };
    socket.on('receive_message', onReceive);
    // Notification mathi javab aapyo -> e chat vanchai gai
    const onChatRead = ({ type, id }) => setUnread((old) => ({ ...old, [chatKey(type, id)]: 0 }));
    socket.on('chat_read', onChatRead);

    // Message badlayo (reaction / edit / badha mate delete): fakt aavela field badlo
    const onUpdated = ({ id, ...changes }) => {
      if (changes.deleted_at) callMessages.leave([id]); // call ni screen parthi pan
      setMessages((old) =>
        old.map((m) => {
          if (m.id === id) return { ...m, ...changes };
          // bija message na reply quote ma pan navu lakhan
          if (m.reply_to?.id === id) {
            const r = { ...m.reply_to };
            if ('text' in changes) r.text = changes.text;
            if (changes.deleted_at)
              Object.assign(r, { deleted: true, text: '', file_name: null, file_type: null, media_kind: null });
            return { ...m, reply_to: r };
          }
          return m;
        }),
      );
      const patchLast = (list) =>
        list.map((c) => (c.last_message?.id === id ? { ...c, last_message: { ...c.last_message, ...changes } } : c));
      setUsers(patchLast);
      setGroups(patchLast);
    };
    socket.on('message_updated', onUpdated);

    // Popup ma mokalnar no photo
    const personOf = (id, name) => {
      const url = usersRef.current.find((u) => u.id === id)?.avatar_url;
      return { name, photo: url ? fileUrl(url) : null };
    };

    // Koi e MARA message par react karyu -> message jevi j browser notification
    // (chat khuli nathi ATHVA user biji tab/window ma che)
    const onReaction = (r) => {
      const inGroup = Boolean(r.group_id);
      const key = inGroup ? chatKey('group', r.group_id) : chatKey('user', r.user_id);
      const chatIsOpen = selectedRef.current?.key === key;
      if (chatIsOpen && !document.hidden) return;

      const found = inGroup
        ? groupsRef.current.find((g) => g.id === r.group_id)
        : usersRef.current.find((u) => u.id === r.user_id);
      if (found?.muted || found?.locked) return; // mute / lock kareli chat
      showNotification({
        title: inGroup ? `${nameOf(r.user_id, r.user_name)} @ ${found?.name || 'Group'}` : nameOf(r.user_id, r.user_name),
        body: `${r.emoji} reacted to: "${shortText(r)}"`,
        tag: `react_${r.message_id}`, // ek j message par fari react kare to e j popup update thay
        person: personOf(r.user_id, nameOf(r.user_id, r.user_name)),
        data: { chat: inGroup ? { type: 'group', id: r.group_id } : { type: 'user', id: r.user_id } },
        alsoPushed: true,
      });
    };
    socket.on('reaction_added', onReaction);

    // Server e message na lidho (jem ke block) -> karan batavo
    const onMessageError = ({ error }) => setFileError(error);
    socket.on('message_error', onMessageError);

    // "Mara mate delete" -> list mathi kadho
    const onHidden = ({ id }) => {
      setMessages((old) => old.filter((m) => m.id !== id));
      callMessages.leave([id]);
    };
    // Mara bija tab mathi "Clear chat" thayu
    const onChatCleared = ({ type, id }) => applyChatClearedRef.current?.(type, id);
    socket.on('chat_cleared', onChatCleared);
    socket.on('message_hidden', onHidden);

    // Disappearing: koi e (me ke samne vala e) chat no timer badlyo
    const onDisappearingChanged = ({ type, id, seconds }) => patchChat({ type, id }, { disappear_seconds: seconds });
    socket.on('disappearing_changed', onDisappearingChanged);
    // Samay puro thayela message server e bhunsya -> list mathi kadho, reply quote ma "deleted"
    const onExpired = ({ ids }) => {
      const gone = new Set(ids);
      callMessages.leave(ids);
      setMessages((old) =>
        old
          .filter((m) => !gone.has(m.id))
          .map((m) => (m.reply_to && gone.has(m.reply_to.id) ? { ...m, reply_to: null } : m)),
      );
      // Sidebar no chhello message gayo hoy to list fari lavo (have pachhi no chhello dekhay)
      const hit = (list) => list.some((c) => gone.has(c.last_message?.id));
      if (hit(usersRef.current)) loadUsers();
      if (hit(groupsRef.current)) loadGroups();
    };
    socket.on('messages_expired', onExpired);

    // Scheduled message mokalayo / radd thayo / bija tab ma umerayo -> khuli chat hoy to yaadi taji karo
    const onScheduledChanged = ({ type, id }) => {
      const open = selectedRef.current;
      if (open?.key === chatKey(type, id)) loadScheduled(open);
    };
    socket.on('scheduled_changed', onScheduledChanged);
    // Poll ma koi e vote aapyo / badlyo
    const onPollUpdated = ({ message_id, poll }) =>
      setMessages((old) => old.map((m) => (m.id === message_id ? { ...m, poll } : m)));
    socket.on('poll_updated', onPollUpdated);
    // Checklist ma koi e tick karyu / item umeryu
    const onChecklistUpdated = ({ message_id, checklist }) =>
      setMessages((old) => old.map((m) => (m.id === message_id ? { ...m, checklist } : m)));
    socket.on('checklist_updated', onChecklistUpdated);
    // 🔔 Reminder no samay thayo: app ma patti + browser popup (click -> e message par)
    const onReminder = ({ message, chat }) => {
      setReminderToast({ message, chat });
      setMessages((old) => old.map((m) => (m.id === message.id ? { ...m, remind_at: null } : m)));
      const found = chatsRef.current.find((c) => c.type === chat.type && c.id === chat.id);
      showNotification({
        title: '🔔 Reminder',
        body: found?.locked ? 'A message in your locked chats' : `${found?.name || 'Chat'}: ${shortText(message)}`,
        tag: `reminder_${message.id}`,
        data: { chat, messageId: message.id },
      });
    };
    socket.on('reminder', onReminder);
    // 📅 Plan ma koi e Going / Maybe / No kahyu
    const onEventUpdated = ({ message_id, event }) =>
      setMessages((old) => old.map((m) => (m.id === message_id ? { ...m, event } : m)));
    socket.on('event_updated', onEventUpdated);
    // 📅 Plan 1 kalak ma sharu thay che: reminder jevi j patti + popup
    const onEventReminder = ({ message, chat }) => {
      setReminderToast({ message, chat, label: 'Starting in 1 hour' });
      const found = chatsRef.current.find((c) => c.type === chat.type && c.id === chat.id);
      showNotification({
        title: '📅 Starting in 1 hour',
        body: found?.locked ? 'A plan in your locked chats' : message.event?.title || '',
        tag: `event_${message.id}`,
        data: { chat, messageId: message.id },
      });
    };
    socket.on('event_reminder', onEventReminder);
    // 📢 Admin e navi patti muki / kadhi
    socket.on('announcement', setAnnouncement);

    loadUsers();
    loadGroups();
    apiFetch('/users/me').then(setProfile).catch(handleError);
    apiFetch('/messages/announcement').then(setAnnouncement).catch(handleError);
    apiFetch('/users/me/chat-lock')
      .then((r) => setHasLockPin(r.has_pin))
      .catch(handleError);
    return () => {
      socket.off('users_changed', loadUsers);
      socket.off('users_changed', loadProfile);
      socket.off('groups_changed', loadGroups);
      socket.off('groups_changed', loadUsers);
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
      socket.off('chat_cleared', onChatCleared);
      socket.off('disappearing_changed', onDisappearingChanged);
      socket.off('messages_expired', onExpired);
      socket.off('scheduled_changed', onScheduledChanged);
      socket.off('chat_read', onChatRead);
      socket.off('poll_updated', onPollUpdated);
      socket.off('checklist_updated', onChecklistUpdated);
      socket.off('reminder', onReminder);
      socket.off('event_updated', onEventUpdated);
      socket.off('event_reminder', onEventReminder);
      socket.off('announcement', setAnnouncement);
      socket.off('reaction_added', onReaction);
      socket.off('message_error', onMessageError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.id]);

  // ---------- Dark mode (browser ma yaad rahe) ----------
  useEffect(() => {
    document.body.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  // ---------- Rang ni theme (⋮ menu mathi, browser ma yaad rahe) ----------
  useEffect(() => {
    THEMES.forEach((t) => document.body.classList.toggle(`theme-${t.key}`, t.key === colorTheme));
    localStorage.setItem('colorTheme', colorTheme);
  }, [colorTheme]);

  // ---------- Chat theme (khuli chat no wallpaper, browser ma yaad rahe) ----------
  const setChatWallpaper = (key, wallpaper) =>
    setWallpapers((old) => {
      const next = { ...old };
      if (wallpaper === 'default') delete next[key];
      else next[key] = wallpaper;
      saveWallpapers(next);
      return next;
    });

  // ---------- 🎂 Birthday: aaje kono janmdivas? (roj ek j vaar patti) ----------
  const birthdayIds = users
    .filter((u) => u.birthday_today)
    .map((u) => u.id)
    .join(',');
  useEffect(() => {
    const today = users.filter((u) => u.birthday_today && firstTimeToday(`bday-wish:${u.id}`));
    if (today.length) setBirthdayToast((t) => ({ ...t, users: today }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birthdayIds]);
  // Maro potano birthday: confetti + shubhechha (aaje ek vaar)
  useEffect(() => {
    if (isBirthdayToday(profile?.birthday) && firstTimeToday('bday-mine')) {
      setBirthdayToast((t) => ({ ...t, mine: true }));
      playEffect('confetti');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.birthday]);
  // Birthday vala ni chat kholi -> confetti (aaje ek vaar)
  useEffect(() => {
    const u = selected?.type === 'user' && users.find((x) => x.id === selected.id);
    if (u?.birthday_today && firstTimeToday(`bday-chat:${u.id}`)) playEffect('confetti');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.key]);
  // "Wish" -> chat kholo ane shubhechha taiyar (mokalta confetti jate)
  const wishBirthday = (u) => {
    setBirthdayToast(null);
    const key = chatKey('user', u.id);
    openChat({ ...u, type: 'user', key });
    setDraft(key, `Happy birthday ${u.real_name}! 🎂🎉`);
  };

  // Starred mathi chat kholi hoy to message aavya pachhi e message par jao
  useEffect(() => {
    if (pendingJump.current && messages.some((m) => m.id === pendingJump.current)) {
      const id = pendingJump.current;
      pendingJump.current = null;
      setTimeout(() => jumpTo(id), 50);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  // ---------- Browser tab na title ma total unread batavo: "(3) Chat App" ----------
  useEffect(() => {
    const total = Object.values(unread).reduce((a, b) => a + b, 0);
    document.title = total ? `(${total}) Chat App` : 'Chat App';
  }, [unread]);

  // Browser pase notification ni permission mago (button click par j magvi, e browser no niyam che)
  const askPermission = async () => {
    setNotifPermission(await askNotificationPermission());
    enablePush();
  };

  // ---------- Notification par tap -> sidhi e chat ----------
  const openFromNotification = ({ chat, messageId, page }) => {
    if (page === 'requests') {
      setSelected(null); // phone ma chat khuli hoy to list par aavo
      setShowRequests(true);
      return;
    }
    const found = chat && chatsRef.current.find((c) => c.type === chat.type && c.id === chat.id);
    if (!found) return;
    if (messageId) openReminderRef.current?.({ message: { id: messageId }, chat }); // locked hoy to PIN mange
    else if (found.locked && selectedRef.current?.key !== found.key) askPin(() => setSelected(found)); // PIN pachhi sidhi e j chat
    else setSelected(found);
  };
  const openFromNotificationRef = useRef(openFromNotification);
  openFromNotificationRef.current = openFromNotification;
  const markChatRead = (chat) => {
    setUnread((old) => ({ ...old, [chatKey(chat.type, chat.id)]: 0 }));
    if (chat.type === 'group') socket.emit('mark_group_read', { group_id: chat.id });
    else socket.emit('mark_seen', { other_id: chat.id });
  };
  // Chat kholya vagar javab (notification / call ni screen mathi). Na mokalay to Error
  const quickReply = (chat, text) =>
    new Promise((resolve, reject) => {
      const isGroupChat = chat.type === 'group';
      const target = isGroupChat ? { group_id: chat.id } : { receiver_id: chat.id };
      const event = isGroupChat ? 'group_message' : 'private_message';
      socket.timeout(8000).emit(event, { ...target, text }, (err, res) => {
        if (err || res?.error) return reject(new Error(res?.error || 'Not sent. Check your internet connection'));
        markChatRead(chat);
        resolve();
      });
    });
  useEffect(() => {
    return onNotificationAction({
      onClick: (data) => openFromNotificationRef.current(data),
      onRead: ({ chat }) => markChatRead(chat),
      onReply: ({ chat, text }) => quickReply(chat, text).catch((err) => setFileError(err.message)),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // App bandh hati ne tap thi khuli: chats ni yaadi aave etle e chat kholo
  useEffect(() => {
    if (link.current === undefined) link.current = takeLink();
    if (!link.current) return;
    const { chat } = link.current;
    if (chat && !(chat.type === 'group' ? groups : users).length) return;
    openFromNotificationRef.current(link.current);
    link.current = null;
  }, [users, groups]);

  // Chat kholi ke app par pacha aavya -> e chat / call ni notification hatavo
  useEffect(() => {
    const clear = () => {
      if (document.hidden) return;
      const open = selectedRef.current;
      if (!open) return;
      closeNotifications(`chat_${open.type}_${open.id}`);
      closeNotifications(`call_${open.type}_${open.id}`);
      if (open.locked) closeNotifications('locked_chats');
    };
    clear();
    document.addEventListener('visibilitychange', clear);
    return () => document.removeEventListener('visibilitychange', clear);
  }, [selected?.key]);

  // ---------- 3) Chat kholo tyare juna message DB thi lavo ----------
  // (loadChat niche che; socket listener mate ref ma pan rakhiye - niche set thay)
  // Fari jodaya pachhi pan aa j vaparay (connection tutyu e vakhte aavela message lava).
  // Haju server sudhi na pahonchela (🕓 / ⚠) kamchalau message rakhi muko.
  const loadChat = (chat) => {
    const keepTemp = (list) => (old) => [...list, ...old.filter((m) => m.temp)];
    const stillOpen = () => selectedRef.current?.key === chat.key; // vachche biji chat kholi hoy to nahi
    if (chat.type === 'group') {
      return apiFetch(`/groups/${chat.id}/messages`)
        .then((data) => {
          if (!stillOpen()) return;
          setMessages(keepTemp(data.messages));
          setMembers(data.members);
          if (!document.hidden) socket.emit('mark_group_read', { group_id: chat.id });
        })
        .catch(handleError);
    }
    // "Hu kon chhu" server token thi jaane che, etle URL ma fakt samne vala nu id
    return apiFetch(`/users/messages/${chat.id}`)
      .then((list) => {
        if (!stillOpen()) return;
        setMessages(keepTemp(list));
        // chat kholi etle samne vala na message "seen" (tab dekhati hoy to j)
        if (!document.hidden) socket.emit('mark_seen', { other_id: chat.id });
      })
      .catch(handleError);
  };
  loadChatRef.current = loadChat;

  useEffect(() => {
    if (!selected) return;
    const { type, id, key } = selected;
    setUnread((old) => ({ ...old, [key]: 0 })); // chat kholi etle unread 0
    setMessages([]);
    setMembers([]);

    loadChat({ type, id, key });
    loadScheduled(selected);

    // biji chat kholi etle: "typing" bandh, ane file / photo / panel bandh
    return () => {
      stopTyping();
      clearPending();
      setFileError('');
      setLightboxIndex(null);
      setShowMedia(false);
      setShowInfo(false);
      setShowChatTheme(false);
      setShowDisappearing(false);
      setScheduled([]);
      setShowSchedule(false);
      setShowScheduledList(false);
      setShowPollModal(false);
      setShowChecklistModal(false);
      setShowEventModal(false);
      setShowDoodle(false);
      setSilent(false);
      setRemindMsg(null);
      setEffect(null);
      setReplyTo(null);
      setEditing(null);
      setSearchOpen(false);
      setSearchQuery('');
      voice.cancel();
      setSelectedIds(null);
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
  const openFromSearch = (chat) => {
    setListSearch('');
    if (chat.hidden) updateSettings(chat, { hidden: false }); // list mathi kadheli chat fari kholi -> pachhi list ma
    openChat(chat);
  };
  // Request sweekarai: navi chat turant kholo
  const openNewContact = (person) => {
    loadUsers();
    openFromSearch({ ...withNickname(person), type: 'user', key: chatKey('user', person.id) });
  };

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
    if (!selected) return;
    if (editing) setEditText(value);
    else setDraft(selected.key, value);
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
        errors.push(`${f.name}: larger than ${MAX_FILE_SIZE_MB} MB`);
        return false;
      }
      return true;
    });
    const room = MAX_FILES - pendingRef.current.length;
    if (ok.length > room) errors.push(`You can send up to ${MAX_FILES} files at once`);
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
  // 1) Message turant 🕓 sathe chat ma dekhay (kamchalau, "temp")
  // 2) Server ne mokalo ane "malyu" (ack) ni 8 second raah juo
  // 3) Server no message aave tyare kamchalau ne badle (client_id thi oolkhay)
  // 4) Ack na aave -> "⚠ Mokalyo nahi · Retry" ane connection fari jodo (mrut connection)
  const SEND_TIMEOUT_MS = 8000;
  const emitMessage = (chat, payload, existingClientId) => {
    const clientId = existingClientId || `c${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const body = { ...payload, client_id: clientId };
    const temp = {
      id: `temp-${clientId}`,
      client_id: clientId,
      temp: true,
      status: 'pending',
      chat,
      payload,
      sender_id: me.id,
      sender_name: me.name,
      text: payload.text || '',
      file_url: payload.file?.file_url || null,
      file_name: payload.file?.file_name || null,
      file_type: payload.file?.file_type || null,
      file_size: payload.file?.file_size || null,
      media: payload.media || null,
      reply_to: payload.reply_to_id ? messagesRef.current.find((m) => m.id === payload.reply_to_id) || null : null,
      reactions: [],
      created_at: new Date().toISOString(),
    };
    if (selectedRef.current?.key === chat.key) {
      setMessages((old) =>
        old.some((m) => m.client_id === clientId)
          ? old.map((m) => (m.client_id === clientId ? temp : m))
          : [...old, temp],
      );
    }

    const event = chat.type === 'group' ? 'group_message' : 'private_message';
    const target = chat.type === 'group' ? { group_id: chat.id } : { receiver_id: chat.id };
    socket.timeout(SEND_TIMEOUT_MS).emit(event, { ...target, ...body }, (err, res) => {
      if (!err && res?.ok) return; // server no message receive_message thi aavse ane temp ne badlse
      setMessages((old) =>
        old.map((m) => (m.client_id === clientId && m.temp ? { ...m, status: 'failed', error: res?.error } : m)),
      );
      if (err) {
        // javab j na aavyo -> connection mrut hashe, todi ne fari jodo
        socket.disconnect();
        socket.connect();
      }
    });
  };

  // ⚠ par "Retry": e j client_id thi fari mokalo (server e pehla save karyo hoy to dublicate na dekhay)
  const retryMessage = (m) => emitMessage(m.chat, m.payload, m.client_id);
  const discardMessage = (m) => setMessages((old) => old.filter((x) => x.id !== m.id));

  const updateItem = (id, changes) => setPending((old) => old.map((it) => (it.id === id ? { ...it, ...changes } : it)));

  const send = async (e) => {
    e.preventDefault();
    if (!selected || uploading) return;

    // Edit chalu hoy to navo message nahi, juno sudharo
    if (editing) {
      const target = editing;
      socket.emit('edit_message', { message_id: target.id, text }, (res) => res?.error && setFileError(res.error));
      setEditing(null);
      stopTyping();
      return;
    }

    const items = pendingRef.current;
    if (!text.trim() && !items.length) return;
    const chat = selected; // upload vachche chat badlay to pan sachi chat ma j jaay
    const caption = text;
    const replyId = replyTo?.id || null;
    setDraft(chat.key, '');
    setFileError('');
    setReplyTo(null);
    stopTyping();

    // Effect: pasand karelu, nahi to lakhan mathi jate (happy birthday -> confetti). Mokalnar ne pan turant dekhay.
    const chosenEffect = effect || autoEffect(caption);
    setEffect(null);
    playEffect(chosenEffect);

    // Text j hoy to sidhu mokalo
    if (!items.length) {
      emitMessage(chat, { text: caption, reply_to_id: replyId, silent, effect: chosenEffect });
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
        emitMessage(chat, {
          text: captionSent ? '' : caption,
          file: uploaded,
          reply_to_id: captionSent ? null : replyId,
          silent,
          effect: captionSent ? null : chosenEffect, // effect pehli file (caption) sathe j
          view_once: chat.type === 'user' && Boolean(item.viewOnce), // ① fakt private chat ma photo
        });
        captionSent = true;
        removePending(item.id);
      } catch (err) {
        if (err.status === 401) return onLogout();
        updateItem(item.id, { progress: null, error: err.message }); // tray ma rahe, fari mokli shakay
      }
    }
    if (!captionSent) setDraft(chat.key, caption); // ek pan file na gai to caption pachhu box ma
    setUploading(false);
  };

  // ---------- GIF / Sticker: pasand karta j mokalo (reply chalu hoy to e sathe) ----------
  const sendMedia = (media) => {
    if (!selected || editing) return;
    emitMessage(selected, { text: '', media, reply_to_id: replyTo?.id || null, silent });
    setReplyTo(null);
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
      emitMessage(chat, { text: '', file: uploaded, reply_to_id: replyId, silent });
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
    setEditText(m.text || '');
  };

  const cancelBanner = () => {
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

  // ---------- Delete (ek ke ghana) + Undo: hooks/useMessageDelete ----------
  const { undo, deleteMessages, undoDelete, commitDelete } = useMessageDelete(setMessages);

  const confirmDelete = (forEveryone) => {
    const targets = deleteTargets;
    if (targets.some((m) => m.id === editing?.id)) cancelBanner();
    setDeleteTargets(null);
    setSelectedIds(null);
    deleteMessages(targets, forEveryone);
  };

  // ---------- Clear chat (fakt mara mate) ----------
  // Screen saaf karo: khuli hoy to message, ane sidebar no chhello message / unread
  const applyChatCleared = (type, id) => {
    const key = chatKey(type, id);
    if (selectedRef.current?.key === key) setMessages([]);
    patchChat({ type, id }, { last_message: null });
    setUnread((old) => ({ ...old, [key]: 0 }));
  };
  const applyChatClearedRef = useRef(null); // socket listener mathi taju function bolavva
  applyChatClearedRef.current = applyChatCleared;

  const clearChat = async (chat) => {
    if (!window.confirm(`Clear all messages in "${chat.name}"? They will be removed only for you.`)) return;
    try {
      await apiFetch(`/chats/${chat.type}/${chat.id}/messages`, { method: 'DELETE' });
      applyChatCleared(chat.type, chat.id);
    } catch (err) {
      setFileError(err.message);
    }
  };

  // ---------- Export chat: aakhi chat .txt file ma download ----------
  const exportChat = async (chat) => {
    try {
      const data = await apiFetch(chat.type === 'group' ? `/groups/${chat.id}/messages` : `/users/messages/${chat.id}`);
      const list = chat.type === 'group' ? data.messages : data;
      if (!list.length) return setFileError('No messages to export');
      const senderOf = (m) => (m.sender_id === me.id ? me.name : nameOf(m.sender_id, m.sender_name));
      downloadText(exportFileName(chat.name), chatToText(chat.name, list, senderOf));
    } catch (err) {
      if (err.status === 401) return onLogout();
      setFileError(err.message);
    }
  };

  // ---------- Ghana message pasand karo (Select) ----------
  const toggleSelect = (m) =>
    setSelectedIds((old) => {
      const next = new Set(old || []);
      if (next.has(m.id)) next.delete(m.id);
      else next.add(m.id);
      return next;
    });
  const selectedMessages = selectedIds ? messages.filter((m) => selectedIds.has(m.id)) : [];

  // Esc = selection bandh
  useEffect(() => {
    if (!selectedIds) return undefined;
    const onKey = (e) => e.key === 'Escape' && setSelectedIds(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedIds]);

  // Reply quote par click -> asli message sudhi scroll ane thodi vaar chamkavo
  const jumpTo = (id) => {
    const el = document.getElementById(`msg-${id}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightId(id);
    setTimeout(() => setHighlightId((cur) => (cur === id ? null : cur)), 1600);
  };

  // ---------- Pin / Star ----------
  const pinMessage = (m, pinned) => socket.emit('pin_message', { message_id: m.id, pinned });

  const starMessage = async (m) => {
    try {
      const { starred } = await apiFetch(`/messages/${m.id}/star`, { method: 'POST' });
      setMessages((old) => old.map((x) => (x.id === m.id ? { ...x, starred } : x)));
    } catch (err) {
      handleError(err);
    }
  };

  // Starred list mathi: e chat kholo ane message par jao
  const openStarred = (m) => {
    const chat = chatsRef.current.find((c) => c.type === m.chat.type && c.id === m.chat.id);
    setShowStarred(false);
    if (!chat) return;
    if (selected?.key === chat.key) return jumpTo(m.id);
    pendingJump.current = m.id;
    openChat(chat);
  };

  // ---------- View once photo: ek j vaar (server pachhi file bhunse) ----------
  const openViewOnce = async (m) => {
    try {
      const blob = await apiBlob(`/messages/${m.id}/view-once`, { method: 'POST' });
      setViewOnceUrl(URL.createObjectURL(blob));
    } catch (err) {
      handleError(err);
      setFileError(err.message);
    }
    setMessages((old) =>
      old.map((x) => (x.id === m.id ? { ...x, viewed_at: x.viewed_at || new Date().toISOString() } : x)),
    );
  };

  // ---------- 🔔 Message reminder (fakt mane) ----------
  const saveReminder = async (m, remindAt) => {
    try {
      const { remind_at } = await apiFetch(`/messages/${m.id}/remind`, {
        method: 'POST',
        body: { remind_at: remindAt },
      });
      setMessages((old) => old.map((x) => (x.id === m.id ? { ...x, remind_at } : x)));
      return null;
    } catch (err) {
      return err.message;
    }
  };
  const removeReminder = async (m) => {
    try {
      await apiFetch(`/messages/${m.id}/remind`, { method: 'DELETE' });
      setMessages((old) => old.map((x) => (x.id === m.id ? { ...x, remind_at: null } : x)));
      return null;
    } catch (err) {
      return err.message;
    }
  };
  // Reminder patti / popup par "Open": e chat kholo ane message par jao (locked hoy to pehla PIN)
  const openReminder = ({ message, chat }) => {
    setReminderToast(null);
    const go = () => openStarred({ id: message.id, chat });
    const found = chatsRef.current.find((c) => c.type === chat.type && c.id === chat.id);
    if (found?.locked) askPin(go);
    else go();
  };
  const openReminderRef = useRef(null); // socket / browser popup mathi taju function
  openReminderRef.current = openReminder;

  // ---------- ✅ Group checklist ----------
  const createChecklist = (list) =>
    new Promise((resolve) => {
      socket.timeout(10000).emit('create_checklist', { group_id: selected.id, ...list }, (err, res) => {
        if (err) resolve('Server did not respond. Please try again.');
        else resolve(res?.error || null);
      });
    });
  const ackError = (res) => res?.error && setFileError(res.error);

  // ---------- ✏️ Doodle: doreli photo upload kari ne mokalo. Bhool hoy to lakhan pachhu (popup ma) ----------
  const sendDoodle = async (file, chat = selected) => {
    try {
      const uploaded = await apiUpload('/users/upload', file);
      emitMessage(chat, { text: '', file: uploaded, silent });
      return null;
    } catch (err) {
      if (err.status === 401) onLogout();
      return err.message;
    }
  };

  // ---------- 🚩 Report ----------
  const reportMessage = async (m, reason) => {
    try {
      await apiFetch(`/messages/${m.id}/report`, { method: 'POST', body: { reason } });
      showCallNotice('Thanks, the admin will review it 🚩');
      return null;
    } catch (err) {
      return err.message;
    }
  };
  const hideAnnouncement = () => {
    localStorage.setItem('hiddenAnnouncement', String(announcement.id));
    setHiddenAnnouncement(announcement.id);
  };

  // ---------- 😊 Status + auto-reply ----------
  const saveStatus = async (body) => {
    try {
      const saved = await apiFetch('/users/me/status', { method: 'PUT', body });
      setProfile((p) => ({ ...p, ...saved }));
      return null;
    } catch (err) {
      return err.message;
    }
  };
  const clearStatus = async () => {
    try {
      const saved = await apiFetch('/users/me/status', { method: 'DELETE' });
      setProfile((p) => ({ ...p, ...saved }));
      return null;
    } catch (err) {
      return err.message;
    }
  };

  // ---------- 📅 Group plan ----------
  const createEvent = (plan) =>
    new Promise((resolve) => {
      socket.timeout(10000).emit('create_event', { group_id: selected.id, ...plan }, (err, res) => {
        if (err) resolve('Server did not respond. Please try again.');
        else resolve(res?.error || null);
      });
    });
  const rsvpEvent = (m, status) => socket.emit('rsvp_event', { message_id: m.id, status }, ackError);
  const toggleChecklistItem = (m, item, done) =>
    socket.emit('toggle_checklist_item', { message_id: m.id, item_id: item.id, done }, ackError);
  const addChecklistItem = (m, text) => socket.emit('add_checklist_item', { message_id: m.id, text }, ackError);

  // ---------- 🔒 Chat lock ----------
  // PIN puchho; sacho hoy to then() chalave
  const askPin = (then, look) =>
    setPinPrompt({
      mode: 'verify',
      title: 'Enter chat lock PIN',
      ...look,
      onSubmit: async ({ pin }) => {
        try {
          await apiFetch('/users/me/chat-lock/verify', { method: 'POST', body: { pin } });
          then();
          return null;
        } catch (err) {
          return err.message;
        }
      },
    });
  // PIN banavo / badlo; then() = pachhi shu karvu (jem ke chat lock)
  const setupPin = (then) =>
    setPinPrompt({
      mode: 'set',
      title: hasLockPin ? 'Change chat lock PIN' : 'Create chat lock PIN',
      onSubmit: async ({ pin, current_pin }) => {
        try {
          await apiFetch('/users/me/chat-lock', { method: 'PUT', body: { pin, current_pin } });
          setHasLockPin(true);
          then?.();
          return null;
        } catch (err) {
          return err.message;
        }
      },
    });
  const toggleLock = (chat) => {
    if (chat.locked) return updateSettings(chat, { locked: false });
    const lock = async () => {
      await updateSettings(chat, { locked: true });
      closeChat(); // list mathi chhupay, etle bandh
      if (lockedRow.hidden) showCallNotice('Chat locked and hidden. Type your PIN in search and press Enter to see it');
    };
    if (hasLockPin) lock();
    else setupPin(lock);
  };
  // "🔒 Locked chats" ni line pan chhupavo (hooks/useLockedRow.js). PIN pehla puchho, jethi khatri ke yaad che.
  const hideLockedRow = () =>
    askPin(
      () => {
        lockedRow.hide();
        if (active?.locked) closeChat();
      },
      {
        title: 'Hide locked chats',
        note: 'Enter your chat lock PIN. To see locked chats again, type the same PIN in the search box and press Enter.',
        submitLabel: 'Hide',
      },
    );
  // Search ma PIN nakhi ne line kholi hoy to sidhu, nahi to PIN
  const openLockedChats = () => (lockedRow.revealed ? setShowLocked(true) : askPin(() => setShowLocked(true)));
  // Yaadi mathi bahar: Hide karelu hoy to line ane khuli locked chat fari chhupay (Unhide karo tya sudhi)
  const closeLockedChats = () => {
    setShowLocked(false);
    if (!lockedRow.hidden) return;
    lockedRow.conceal();
    if (active?.locked) closeChat();
  };

  // ---------- Mute / Archive / Block ----------
  const patchChat = (chat, changes) => {
    const apply = (list) => list.map((x) => (x.id === chat.id ? { ...x, ...changes } : x));
    if (chat.type === 'group') setGroups(apply);
    else setUsers((list) => apply(list).map(withNickname));
  };

  const updateSettings = async (chat, changes) => {
    try {
      const saved = await apiFetch(`/chats/${chat.type}/${chat.id}/settings`, { method: 'PUT', body: changes });
      patchChat(chat, saved);
      return true;
    } catch (err) {
      setFileError(err.message);
      return false;
    }
  };

  // Aakhi app nu sound (dar chat nu alag: updateSettings)
  const updateAppSounds = async (changes) => {
    try {
      setProfile(await apiFetch('/users/me', { method: 'PATCH', body: changes }));
    } catch (err) {
      setFileError(err.message);
    }
  };

  // ---------- Scheduled messages ("pachhi mokalo") ----------
  // Javab aave tyare e j chat khuli hoy to j yaadi badlo (vachche chat badlay to juni yaadi na aave)
  const loadScheduled = (chat) =>
    apiFetch(`/chats/${chat.type}/${chat.id}/scheduled`)
      .then((list) => selectedRef.current?.key === chat.key && setScheduled(list))
      .catch(handleError);

  // Popup mathi: lakhelo text aa samaye mokalvo. Bhool hoy to e lakhan pachhu aape (popup ma dekhay).
  const scheduleMessage = async (sendAt) => {
    const chat = selected;
    try {
      const list = await apiFetch(`/chats/${chat.type}/${chat.id}/scheduled`, {
        method: 'POST',
        body: { text, send_at: sendAt },
      });
      setScheduled(list);
      setDraft(chat.key, '');
      stopTyping();
      return null;
    } catch (err) {
      return err.message;
    }
  };

  const cancelScheduled = async (item) => {
    try {
      await apiFetch(`/chats/scheduled/${item.id}`, { method: 'DELETE' });
      setScheduled((old) => old.filter((s) => s.id !== item.id));
    } catch (err) {
      setFileError(err.message);
      loadScheduled(selected); // kadach mokalai gayo hoy
    }
  };

  // ---------- Group poll ----------
  // Popup mathi: { question, options, multiple }. Bhool hoy to e lakhan pachhu aape.
  const createPoll = (poll) =>
    new Promise((resolve) => {
      socket.timeout(10000).emit('create_poll', { group_id: selected.id, ...poll }, (err, res) => {
        if (err) resolve('Server did not respond. Please try again.');
        else resolve(res?.error || null);
      });
    });

  const votePoll = (m, optionIds) =>
    socket.emit(
      'vote_poll',
      { message_id: m.id, option_ids: optionIds },
      (res) => res?.error && setFileError(res.error),
    );

  // Disappearing messages timer (aakhi chat mate). Popup ne kahe ke save thayu ke nahi.
  const setDisappearing = async (chat, seconds) => {
    try {
      const { disappear_seconds } = await apiFetch(`/chats/${chat.type}/${chat.id}/disappearing`, {
        method: 'PUT',
        body: { seconds },
      });
      patchChat(chat, { disappear_seconds });
      return true;
    } catch (err) {
      setFileError(err.message);
      return false;
    }
  };

  // Private chat mari list mathi kadho. Contact rahe: search thi khole ke navo message thay to pachhi list ma aave.
  const deleteChat = async (chat) => {
    const details = 'Your messages are kept. Search for the name to chat again, no new request needed.';
    if (!window.confirm(`Delete ${chat.name} from your chat list?\n\n${details}`)) return;
    const saved = await updateSettings(chat, { hidden: true });
    if (!saved) return;
    setUnread((old) => ({ ...old, [chat.key]: 0 }));
    if (selectedRef.current?.key === chat.key) setSelected(null);
  };

  const toggleBlock = async (user) => {
    if (!user.blocked && !window.confirm(`Block ${user.name}? You won't be able to message each other.`)) return;
    try {
      const { blocked } = await apiFetch(`/users/${user.id}/block`, { method: user.blocked ? 'DELETE' : 'POST' });
      patchChat({ ...user, type: 'user' }, { blocked });
    } catch (err) {
      setFileError(err.message);
    }
  };

  // ---------- Chat ma search ----------
  const searchTerm = searchOpen ? searchQuery.trim().toLowerCase() : '';
  const searchMatches = searchTerm
    ? messages.filter((m) => !m.deleted_at && m.text?.toLowerCase().includes(searchTerm)).map((m) => m.id)
    : [];
  const searchCurrentId = searchMatches.length
    ? searchMatches[searchMatches.length - 1 - (searchIndex % searchMatches.length)]
    : null;

  // Navu result -> e message sudhi scroll (navi thi juna taraf)
  useEffect(() => {
    if (searchCurrentId)
      document.getElementById(`msg-${searchCurrentId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [searchCurrentId]);

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
  };

  // Mobile na "←" button: chat bandh, list pachhi dekhay
  const closeChat = () => {
    closeSearch();
    setShowInfo(false);
    setShowMedia(false);
    setSelected(null);
  };

  // ---------- Phone nu "back": chhelle khulelu bandh karo ----------
  // Call chalu hoy ne biju kai khulu na hoy: ek vaar cheto, jethi bhool thi call na kapay
  useBackClose(inAnyCall, () => showCallNotice('Call is still on. Go back again to leave'), { atBottom: true });
  useBackClose(showLocked, closeLockedChats);
  useBackClose(showArchived, () => setShowArchived(false));
  useBackClose(showStarred, () => setShowStarred(false));
  useBackClose(showCalls, () => setShowCalls(false));
  useBackClose(showRequests, () => setShowRequests(false));
  useBackClose(listSearch, () => setListSearch(''));
  useBackClose(menuOpen, () => setMenuOpen(false));
  useBackClose(selected, closeChat);
  useBackClose(selected && searchOpen, closeSearch);
  useBackClose(selected && selectedIds, () => setSelectedIds(null));
  useBackClose(selected && showMedia, () => setShowMedia(false));
  useBackClose(selected && showInfo, () => setShowInfo(false));
  useBackClose(selected && showChatTheme, () => setShowChatTheme(false));
  useBackClose(selected && showDisappearing, () => setShowDisappearing(false));
  useBackClose(selected && showSchedule, () => setShowSchedule(false));
  useBackClose(selected && showScheduledList, () => setShowScheduledList(false));
  useBackClose(selected && showDoodle, () => setShowDoodle(false));
  useBackClose(isGroup && showPollModal, () => setShowPollModal(false));
  useBackClose(isGroup && showChecklistModal, () => setShowChecklistModal(false));
  useBackClose(isGroup && showEventModal, () => setShowEventModal(false));
  useBackClose(showProfile, () => setShowProfile(false));
  useBackClose(showSecurity, () => setShowSecurity(false));
  useBackClose(soundsFor, () => setSoundsFor(null));
  useBackClose(showStatus, () => setShowStatus(false));
  useBackClose(showCreateGroup, () => setShowCreateGroup(false));
  useBackClose(reportMsg, () => setReportMsg(null));
  useBackClose(remindMsg, () => setRemindMsg(null));
  useBackClose(infoMsg, () => setInfoMsg(null));
  useBackClose(forwardMsg, () => setForwardMsg(null));
  useBackClose(deleteTargets, () => setDeleteTargets(null));
  useBackClose(pinPrompt, () => setPinPrompt(null));
  useBackClose(viewOnceUrl, () => setViewOnceUrl(null));
  useBackClose(lightboxIndex !== null, () => setLightboxIndex(null));

  // ---------- 9) Group: banavo / chhodo ----------
  const onGroupCreated = (group) => {
    setShowCreateGroup(false);
    setFilter('all');
    loadGroups();
    openChat({ ...group, type: 'group', key: chatKey('group', group.id), member_count: 0, last_message: null });
  };

  const leaveGroup = async () => {
    if (!window.confirm(`Exit "${selected.name}" group?`)) return;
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
    if (!m) return 'Start a chat';
    if (m.deleted_at) return '🚫 This message was deleted';
    if (!m.text && mediaKindOf(m)) return mediaLabel(mediaKindOf(m));
    if (!m.file_name) return m.text;
    const kind = fileKind(m.file_type);
    const label =
      kind === 'image'
        ? '📷 Photo'
        : kind === 'video'
          ? '🎥 Video'
          : kind === 'audio'
            ? m.file_name.startsWith('voice-')
              ? '🎤 Voice message'
              : '🎵 Audio'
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

  // Messages vachche divas ni patti: "Today" / "Yesterday" / "Monday" / "12 Dec 2026"
  const dayLabel = (t) => {
    const d = new Date(t);
    const days = Math.floor((new Date(new Date().toDateString()) - new Date(d.toDateString())) / 86400000);
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return d.toLocaleDateString([], { weekday: 'long' });
    return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const sameDay = (a, b) => a && b && new Date(a).toDateString() === new Date(b).toDateString();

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

  // Group ma mara message ni tick: bija BADHA members e joyu hoy to blue ✓✓, nahi to ✓
  const groupTickStatus = (m) => {
    const others = members.filter((x) => x.id !== me.id);
    const seenByAll = others.length > 0 && others.every((x) => (x.last_read_message_id || 0) >= m.id);
    return { seen_at: seenByAll ? m.created_at : null, delivered_at: null };
  };

  // Group typing lakhan: "nir typing..." / "nir, tisha typing..."
  const groupTypingText = (ids) => `${ids.map((id) => nameOf(id)).join(', ')} typing...`;

  // ---------- Sidebar ni list: users + groups, chhelli vaat vala upar ----------
  const contacts = users.filter((u) => u.contact);
  const chats = [
    ...contacts.map((u) => ({ ...u, type: 'user', key: chatKey('user', u.id) })),
    ...groups.map((g) => ({ ...g, type: 'group', key: chatKey('group', g.id) })),
  ].sort((a, b) => {
    const ta = a.last_message ? new Date(a.last_message.created_at).getTime() : 0;
    const tb = b.last_message ? new Date(b.last_message.created_at).getTime() : 0;
    return tb - ta || a.name.localeCompare(b.name);
  });

  const chatsRef = useRef([]);
  chatsRef.current = chats;
  // Khuli chat nu taju roop (list ma naam / photo / mute badlay to header ma pan)
  const active = selected ? { ...selected, ...(chats.find((c) => c.key === selected.key) || {}) } : null;

  // Locked chat badhe thi chhupi (archived ma pan), fakt "🔒 Locked chats" (PIN pachhi) ma
  const lockedChats = chats.filter((c) => c.locked);
  const lockedRow = useLockedRow(me.id);
  // Search thi line dekhadi pan bija ni chat kholi -> line fari chhupavo
  const { conceal: concealLockedRow } = lockedRow;
  useEffect(() => {
    if (selected && !active?.locked) concealLockedRow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.key]);
  // Search ma Enter: lakhelu chat lock no PIN hoy to chhupayeli line pachhi batavo
  const onSearchEnter = async () => {
    if (!lockedChats.length) return;
    try {
      if (!(await lockedRow.reveal(listSearch))) return;
      setListSearch('');
      setShowArchived(false);
    } catch (err) {
      showCallNotice(err.message);
    }
  };
  const visibleChats = chats.filter((c) => !c.locked); // search ma badhi, list ma kadheli (hidden) sivay ni
  const listedChats = visibleChats.filter((c) => !c.hidden);
  const archivedChats = listedChats.filter((c) => c.archived);
  const archivedUnread = archivedChats.filter((c) => unread[c.key] > 0).length;
  const mainChats = showLocked ? lockedChats : showArchived ? archivedChats : listedChats.filter((c) => !c.archived);
  const unreadChats = mainChats.filter((c) => unread[c.key] > 0).length;
  const shownChats = mainChats.filter((c) => {
    if (filter === 'unread') return unread[c.key] > 0;
    if (filter === 'read') return c.last_message && !(unread[c.key] > 0);
    if (filter === 'groups') return c.type === 'group';
    return true;
  });
  const emptyText = {
    all: 'No chats yet. Search for a friend by name above.',
    unread: 'All caught up 🎉',
    read: 'No read chats yet',
    groups: 'No groups yet. Create one with "+ Group" above.',
  }[filter];
  const newRequests = contactsApi.requests.received.length;
  const requestCount = newRequests + contactsApi.requests.sent.length;
  const pinnedMessages = messages
    .filter((m) => m.pinned_at && !m.deleted_at)
    .sort((a, b) => new Date(b.pinned_at) - new Date(a.pinned_at));
  const mentionUsers = isGroup
    ? members.filter((m) => m.id !== me.id).map((m) => ({ ...m, label: nameOf(m.id, m.name) }))
    : null;
  const mentionNames = isGroup ? members.map((m) => m.name) : null;

  // Sidebar na ek chat ni biji line (preview)
  const renderPreview = (c) => {
    const typers = typersIn(c.key);
    if (typers.length) {
      return <small className="typing">{c.type === 'group' ? groupTypingText(typers) : 'typing...'}</small>;
    }
    const draft = c.key !== selected?.key && drafts[c.key]?.trim();
    if (draft) {
      return (
        <small className="user-preview">
          <span>
            <span className="draft-label">Draft:</span> {draft}
          </span>
        </small>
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
    const who = c.type === 'group' && m && !mine ? `${nameOf(m.sender_id, m.sender_name)}: ` : '';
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

  const showAnnouncement = announcement && announcement.id !== hiddenAnnouncement;

  return (
    <>
      {/* 📢 Admin ni patti: badha ni screen par upar (✕ thi mara mate chhupay) */}
      {showAnnouncement && (
        <div className={'announce-bar ' + announcement.level} role="status">
          <span>
            {announcement.level === 'warning' ? '⚠️' : '📢'} {announcement.text}
          </span>
          <button type="button" onClick={hideAnnouncement} aria-label="Dismiss announcement">
            ✕
          </button>
        </div>
      )}
      {/* "has-chat": mobile ma chat khuli hoy tyare list chhupavi ne fakt chat batavo (CSS ma) */}
      <div className={'chat-app' + (selected ? ' has-chat' : '') + (showAnnouncement ? ' with-announce' : '')}>
        {/* Dabi baju: chats */}
        <aside className="sidebar">
          <div className="sidebar-head">
            <div className="me-wrap">
              <button type="button" className="me-btn" onClick={() => setShowProfile(true)} title="My profile">
                <Avatar name={me.name} url={profile?.avatar_url} size="sm" />
                <b>{me.name}</b>
              </button>
              <button type="button" className="my-status" onClick={() => setShowStatus(true)} title="Set status">
                {statusLabel(activeStatus(profile)) || '😊 Set status'}
              </button>
            </div>
            <div className="sidebar-actions">
              <button className="icon-only calls-btn" onClick={() => setShowCalls(true)} title="Call history">
                📞
              </button>
              <button className="new-group-btn" onClick={() => setShowCreateGroup(true)} title="New group">
                + Group
              </button>
              <span className="menu-wrap">
                <button className="icon-only" onClick={() => setMenuOpen((v) => !v)} title="More">
                  ⋮
                </button>
                {menuOpen && (
                  <span className="msg-menu side-menu" onMouseLeave={() => setMenuOpen(false)}>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowProfile(true);
                      }}
                    >
                      👤 Profile
                    </button>
                    {profile?.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenAdmin();
                        }}
                      >
                        🛡️ Admin panel
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowStatus(true);
                      }}
                    >
                      😊 Set status
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowStarred(true);
                      }}
                    >
                      ⭐ Starred messages
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowCalls(true);
                      }}
                    >
                      📞 Call history
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setSoundsFor('app');
                      }}
                    >
                      🎵 Sounds
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowSecurity(true);
                      }}
                    >
                      🔒 Security
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setupPin();
                      }}
                    >
                      🔐 {hasLockPin ? 'Change chat lock PIN' : 'Set chat lock PIN'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowArchived(true);
                      }}
                    >
                      🗄️ Archived chats
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setDark((v) => !v);
                      }}
                    >
                      {dark ? '☀️ Light mode' : '🌙 Dark mode'}
                    </button>
                    {installApp && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          installApp();
                        }}
                      >
                        📲 Install app
                      </button>
                    )}
                    <div className="msg-menu-sep" />
                    <div className="theme-picker">
                      <small>🎨 Theme</small>
                      <div className="theme-swatches">
                        {THEMES.map((t) => (
                          <button
                            key={t.key}
                            type="button"
                            className={'theme-swatch' + (colorTheme === t.key ? ' on' : '')}
                            style={{ '--sw-side': t.side, '--sw-brand': t.brand }}
                            onClick={() => setColorTheme(t.key)}
                            title={t.name}
                            aria-label={`${t.name} theme`}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="msg-menu-sep" />
                    <button type="button" className="danger" onClick={onLogout}>
                      ⎋ Logout
                    </button>
                  </span>
                )}
              </span>
            </div>
          </div>
          {showStarred && <StarredPanel me={me} nameOf={nameOf} onOpen={openStarred} onClose={() => setShowStarred(false)} />}
          {showRequests && (
            <RequestsPanel contacts={contactsApi} onConnected={openNewContact} onClose={() => setShowRequests(false)} />
          )}
          {showCalls && (
            <CallHistoryPanel
              nameOf={nameOf}
              onClose={() => setShowCalls(false)}
              busy={inAnyCall}
              onCallUser={(user, type) => callApi.startCall(user, type)}
              onCallGroup={(group, type) => groupCallApi.joinCall(group.id, type, group.name)}
            />
          )}

          {!connected && (
            <div className="conn-bar" role="status">
              <span className="conn-dot" /> Not connected to server. Reconnecting...
            </div>
          )}

          <div className="list-search">
            <SearchIcon />
            <input
              value={listSearch}
              onChange={(e) => setListSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setListSearch('');
                if (e.key === 'Enter') onSearchEnter();
              }}
              enterKeyHint="search"
              autoCapitalize="none"
              autoComplete="off"
              placeholder="Search people and groups"
              aria-label="Search people and groups"
              maxLength={100}
            />
            {listSearch && (
              <button type="button" onClick={() => setListSearch('')} title="Clear" aria-label="Clear search">
                ✕
              </button>
            )}
          </div>

          <div className="chat-filters">
            {FILTERS.map((f) => (
              <button key={f.key} className={filter === f.key ? 'active' : ''} onClick={() => setFilter(f.key)}>
                {f.label}
                {f.key === 'unread' && unreadChats > 0 && <span className="filter-count">{unreadChats}</span>}
              </button>
            ))}
          </div>

          {notifPermission === 'default' && (
            <button className="notif-btn" onClick={askPermission}>
              🔔 Turn on notifications
            </button>
          )}
          {notifPermission === 'denied' && (
            <p className="hint">🔕 Notifications are blocked. Allow them in your browser's site settings.</p>
          )}

          {listSearch.trim() && (
            <SearchResults
              query={listSearch}
              chats={visibleChats}
              contacts={contactsApi}
              onOpenChat={openFromSearch}
              onConnected={openNewContact}
            />
          )}
          <div className="chat-list" hidden={Boolean(listSearch.trim())}>
            {!showLocked && !showArchived && requestCount > 0 && (
              <button type="button" className="archived-row" onClick={() => setShowRequests(true)}>
                👋 Chat requests
                {newRequests > 0 && <span className="badge">{newRequests}</span>}
              </button>
            )}
            {showLocked ? (
              <button type="button" className="archived-row back" onClick={closeLockedChats}>
                ← 🔒 Locked chats ({lockedChats.length})
              </button>
            ) : (
              lockedRow.visible &&
              !showArchived &&
              lockedChats.length > 0 && (
                <LockedChatsRow
                  hidden={lockedRow.hidden}
                  onOpen={openLockedChats}
                  onHide={hideLockedRow}
                  onUnhide={lockedRow.unhide}
                />
              )
            )}
            {showLocked ? null : showArchived ? (
              <button type="button" className="archived-row back" onClick={() => setShowArchived(false)}>
                ← Archived chats ({archivedChats.length})
              </button>
            ) : (
              archivedChats.length > 0 && (
                <button type="button" className="archived-row" onClick={() => setShowArchived(true)}>
                  🗄️ Archived <span>{archivedChats.length}</span>
                  {archivedUnread > 0 && <span className="badge muted-badge">{archivedUnread}</span>}
                </button>
              )
            )}
            {shownChats.length === 0 && (
              <p className="hint">{showLocked ? 'No locked chats' : showArchived ? 'No archived chats' : emptyText}</p>
            )}
            {shownChats.map((c) => (
              <div
                key={c.key}
                className={'user' + (selected?.key === c.key ? ' active' : '')}
                onClick={() => openChat(c)}
              >
                <Avatar
                  name={c.name}
                  url={c.avatar_url}
                  group={c.type === 'group'}
                  online={c.type === 'user' && online.has(c.id)}
                />
                <div className="user-info">
                  <div className="user-row">
                    <span className="user-name">
                      {c.name}
                      {c.birthday_today && (
                        <span className="list-status" title="Birthday today!">
                          🎂
                        </span>
                      )}
                      {activeStatus(c) && (
                        <span className="list-status" title={statusLabel(activeStatus(c))}>
                          {activeStatus(c).emoji || '💬'}
                        </span>
                      )}
                    </span>
                    {c.type === 'group' && groupCallApi.activeCalls[c.id] && (
                      <span className="live-call" title="Call in progress">
                        📞 {groupCallApi.activeCalls[c.id].participants.length}
                      </span>
                    )}
                    {c.muted && (
                      <span className="muted-icon" title="Muted">
                        🔕
                      </span>
                    )}
                    {c.last_message && (
                      <small className={'user-time' + (unread[c.key] > 0 ? ' unread' : '')}>
                        {listTime(c.last_message.created_at)}
                      </small>
                    )}
                  </div>
                  <div className="user-row">
                    {renderPreview(c)}
                    {unread[c.key] > 0 && (
                      <span className={'badge' + (c.muted ? ' muted-badge' : '')}>{unread[c.key]}</span>
                    )}
                  </div>
                </div>
                {c.type === 'user' && !c.locked && (
                  <button
                    type="button"
                    className="user-delete"
                    onClick={(e) => {
                      e.stopPropagation(); // chat na khule
                      deleteChat(c);
                    }}
                    title="Delete chat"
                    aria-label={`Delete chat with ${c.name}`}
                  >
                    <TrashIcon />
                  </button>
                )}
              </div>
            ))}
          </div>
        </aside>

        {/* Jamni baju: chat */}
        <main
          className={'chat' + (selected && wallpapers[selected.key] ? ` wall-${wallpapers[selected.key]}` : '')}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          {!selected ? (
            <div className="empty">Select a user or group on the left to start chatting</div>
          ) : (
            <>
              <div className="chat-head">
                {/* Fakt mobile ma dekhay (CSS): chat bandh kari ne list par pachha */}
                <button type="button" className="back-btn" onClick={closeChat} title="Back" aria-label="Back to chats">
                  <BackIcon />
                </button>
                <Avatar
                  name={active.name}
                  url={active.avatar_url}
                  group={isGroup}
                  onClick={() => {
                    setShowMedia(false);
                    setShowInfo((v) => !v);
                  }}
                />
                <div
                  className="chat-head-info clickable"
                  onClick={() => {
                    setShowMedia(false);
                    setShowInfo((v) => !v);
                  }}
                >
                  <b>
                    {active.name} {active.muted && <span className="muted-icon">🔕</span>}
                    {active.birthday_today && (
                      <span className="muted-icon" title="Birthday today!">
                        🎂
                      </span>
                    )}
                    {active.disappear_seconds > 0 && (
                      <span
                        className="muted-icon"
                        title={`Disappearing messages: ${timerLabel(active.disappear_seconds)}`}
                      >
                        ⏳
                      </span>
                    )}
                  </b>
                  {isTypingHere ? (
                    <small className="status typing">{isGroup ? groupTypingText(typersHere) : 'typing...'}</small>
                  ) : isGroup ? (
                    <small className="status">
                      {members.map((m) => (m.id === me.id ? 'You' : nameOf(m.id, m.name))).join(', ') || 'Group'}
                    </small>
                  ) : active.blocked ? (
                    <small className="status">Blocked</small>
                  ) : (
                    <small className={online.has(selected.id) ? 'status online' : 'status'}>
                      {online.has(selected.id) ? 'online' : lastSeenText(active.last_seen)}
                      {activeStatus(active) && (
                        <span className="head-status"> · {statusLabel(activeStatus(active))}</span>
                      )}
                    </small>
                  )}
                </div>
                <div className="chat-head-actions">
                  {/* Group ma call chalu che ane hu andar nathi -> "Join" */}
                  {isGroup && groupCallApi.activeCalls[active.id] && !groupCallApi.inCall && (
                    <button
                      type="button"
                      className="join-call-btn"
                      onClick={() =>
                        groupCallApi.joinCall(active.id, groupCallApi.activeCalls[active.id].type, active.name)
                      }
                      disabled={Boolean(callApi.call)}
                      title="Join the ongoing call"
                    >
                      {groupCallApi.activeCalls[active.id].type === 'video' ? <VideoIcon /> : <PhoneIcon />}
                      Join ({groupCallApi.activeCalls[active.id].participants.length})
                    </button>
                  )}
                  {/* Call buttons: 1-to-1 (block na hoy) ane group (koi call chalu na hoy) */}
                  {(isGroup ? !groupCallApi.activeCalls[active.id] : !active.blocked) && (
                    <>
                      <button
                        type="button"
                        className="media-btn icon call-start"
                        onClick={() =>
                          isGroup
                            ? groupCallApi.joinCall(active.id, 'audio', active.name)
                            : callApi.startCall(active, 'audio')
                        }
                        disabled={inAnyCall}
                        title={isGroup ? 'Group voice call' : 'Voice call'}
                      >
                        <PhoneIcon />
                      </button>
                      <button
                        type="button"
                        className="media-btn icon call-start"
                        onClick={() =>
                          isGroup
                            ? groupCallApi.joinCall(active.id, 'video', active.name)
                            : callApi.startCall(active, 'video')
                        }
                        disabled={inAnyCall}
                        title={isGroup ? 'Group video call' : 'Video call'}
                      >
                        <VideoIcon />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className={'media-btn icon' + (searchOpen ? ' on' : '')}
                    onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
                    title="Search in this chat"
                  >
                    <SearchIcon />
                  </button>
                  <button
                    type="button"
                    className="media-btn"
                    onClick={() => {
                      setShowMedia(false);
                      setShowInfo((v) => !v);
                    }}
                    title={isGroup ? 'Group info' : 'Contact info'}
                  >
                    {isGroup ? '👥' : 'ℹ️'}
                  </button>
                  <button
                    type="button"
                    className="media-btn"
                    onClick={() => {
                      setShowInfo(false);
                      setShowMedia((v) => !v);
                    }}
                    title="Photos, files and media"
                  >
                    📁
                  </button>
                  <ChatMenu
                    chat={active}
                    isGroup={isGroup}
                    onInfo={() => {
                      setShowMedia(false);
                      setShowInfo(true);
                    }}
                    onSearch={() => setSearchOpen(true)}
                    onMedia={() => {
                      setShowInfo(false);
                      setShowMedia(true);
                    }}
                    onSelect={() => setSelectedIds(new Set())}
                    onToggleMute={() => updateSettings(active, { muted: !active.muted })}
                    onToggleArchive={() => updateSettings(active, { archived: !active.archived })}
                    onTheme={() => setShowChatTheme(true)}
                    onSounds={() => setSoundsFor('chat')}
                    onDisappearing={() => setShowDisappearing(true)}
                    onToggleLock={() => toggleLock(active)}
                    onExport={() => exportChat(active)}
                    onClearChat={() => clearChat(active)}
                    onToggleBlock={() => toggleBlock(active)}
                    onDeleteChat={() => deleteChat(active)}
                    onLeaveGroup={leaveGroup}
                  />
                </div>
              </div>

              {searchOpen && (
                <ChatSearchBar
                  query={searchQuery}
                  onQuery={(q) => {
                    setSearchQuery(q);
                    setSearchIndex(0);
                  }}
                  count={searchMatches.length}
                  index={searchIndex % Math.max(searchMatches.length, 1)}
                  onNext={() => setSearchIndex((i) => i + 1)}
                  onPrev={() => setSearchIndex((i) => (i - 1 + searchMatches.length) % searchMatches.length)}
                  onClose={closeSearch}
                />
              )}
              <PinnedBar pinned={pinnedMessages} onJump={jumpTo} onUnpin={(m) => pinMessage(m, false)} />
              {active.disappear_seconds > 0 && (
                <button type="button" className="disappear-bar" onClick={() => setShowDisappearing(true)}>
                  ⏳ New messages disappear after {timerLabel(active.disappear_seconds)}. Tap to change.
                </button>
              )}

              {selectedIds && (
                <div className="select-bar" role="toolbar" aria-label="Selected messages">
                  <button
                    type="button"
                    className="select-close"
                    onClick={() => setSelectedIds(null)}
                    title="Cancel (Esc)"
                  >
                    ✕
                  </button>
                  <b>{selectedMessages.length} selected</b>
                  <button
                    type="button"
                    className="select-delete"
                    disabled={!selectedMessages.length}
                    onClick={() => setDeleteTargets(selectedMessages)}
                  >
                    🗑️ Delete
                  </button>
                </div>
              )}
              <div className="messages" ref={keepBottomRef} onMouseDown={keepFocusOnPhone}>
                {messages.map((m, i) => {
                  const mine = m.sender_id === me.id;
                  const prev = messages[i - 1];
                  const next = messages[i + 1];
                  const newDay = !sameDay(prev?.created_at, m.created_at);
                  // Ek j vyakti na lagatar message ek "group" bane (vachche nani jagya, khuna jodayela)
                  const groupFirst = newDay || prev?.sender_id !== m.sender_id;
                  const groupLast = !next || next.sender_id !== m.sender_id || !sameDay(next.created_at, m.created_at);
                  return (
                    <Fragment key={m.id}>
                      {newDay && (
                        <div className="day-sep">
                          <span>{dayLabel(m.created_at)}</span>
                        </div>
                      )}
                      <MessageItem
                        groupFirst={groupFirst}
                        groupLast={groupLast}
                        message={m}
                        mine={mine}
                        me={me}
                        // group ma bija na message upar naam (ek j vyakti na lagatar message ma ek j vaar)
                        showName={isGroup && !mine && messages[i - 1]?.sender_id !== m.sender_id}
                        nameColor={nameColor(m.sender_id)}
                        ticks={<MessageTicks message={isGroup ? groupTickStatus(m) : m} />}
                        highlighted={highlightId === m.id}
                        nameOf={nameOf}
                        onOpenImage={openImage}
                        onJumpTo={jumpTo}
                        onReply={startReply}
                        onReact={react}
                        onEdit={startEdit}
                        onForward={setForwardMsg}
                        onDelete={(m) => setDeleteTargets([m])}
                        selectMode={Boolean(selectedIds)}
                        selected={Boolean(selectedIds?.has(m.id))}
                        onSelect={toggleSelect}
                        onVote={votePoll}
                        onToggleChecklist={toggleChecklistItem}
                        onAddChecklistItem={addChecklistItem}
                        onRemind={setRemindMsg}
                        onOpenViewOnce={openViewOnce}
                        onReplayEffect={playEffect}
                        onRsvp={rsvpEvent}
                        onReport={setReportMsg}
                        onCopy={copyText}
                        onRetry={retryMessage}
                        onDiscard={discardMessage}
                        onPin={pinMessage}
                        onStar={starMessage}
                        onInfo={setInfoMsg}
                        mentionNames={mentionNames}
                        search={searchTerm}
                        searchCurrent={searchCurrentId === m.id}
                      />
                    </Fragment>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {/* Koi type kare che -> chat ni sauthi niche, message box ni upar */}
              {isTypingHere && (
                <div
                  className="typing-row"
                  aria-live="polite"
                  aria-label={isGroup ? groupTypingText(typersHere) : `${active.name} typing`}
                >
                  <span className="typing-avatar">{initials(isGroup ? nameOf(typersHere[0]) : active.name)}</span>
                  <span className="typing-dots">
                    <span />
                    <span />
                    <span />
                  </span>
                </div>
              )}
              <AttachmentTray
                items={pending}
                uploading={uploading}
                onRemove={removePending}
                allowViewOnce={!isGroup}
                onToggleViewOnce={(id) =>
                  setPending((old) => old.map((it) => (it.id === id ? { ...it, viewOnce: !it.viewOnce } : it)))
                }
              />
              {(fileError || voice.error) && <div className="file-error-bar">{fileError || voice.error}</div>}
              {undo && (
                <div className="undo-bar" role="status">
                  <span>
                    🗑️ {undo.count > 1 ? `${undo.count} messages deleted` : 'Message deleted'}
                    {undo.forEveryone ? ' (for everyone)' : ''}
                  </span>
                  <button type="button" onClick={undoDelete}>
                    Undo ({undo.secondsLeft})
                  </button>
                </div>
              )}

              {scheduled.length > 0 && (
                <button type="button" className="scheduled-bar" onClick={() => setShowScheduledList(true)}>
                  ⏰ {scheduled.length} scheduled {scheduled.length === 1 ? 'message' : 'messages'} · View
                </button>
              )}

              {!isGroup && active.blocked ? (
                <div className="blocked-bar">
                  You blocked {active.name}.{' '}
                  <button type="button" onClick={() => toggleBlock(active)}>
                    Unblock
                  </button>
                </div>
              ) : (
                <Composer
                  onSchedule={() => setShowSchedule(true)}
                  onCreatePoll={isGroup ? () => setShowPollModal(true) : undefined}
                  onCreateChecklist={isGroup ? () => setShowChecklistModal(true) : undefined}
                  onCreateEvent={isGroup ? () => setShowEventModal(true) : undefined}
                  onDoodle={() => setShowDoodle(true)}
                  onDrawTogether={isGroup ? undefined : () => together.start(active, 'draw')}
                  onWatchTogether={isGroup ? undefined : () => together.start(active, 'watch')}
                  onPlayTogether={isGroup ? undefined : () => together.start(active, 'game')}
                  silent={silent}
                  onToggleSilent={() => setSilent((v) => !v)}
                  effect={effect}
                  onEffectChange={setEffect}
                  mentionUsers={mentionUsers}
                  text={text}
                  onTextChange={onTextChange}
                  onPaste={onPaste}
                  onSubmit={send}
                  onPickFiles={addFiles}
                  hasFiles={pending.length > 0}
                  uploading={uploading}
                  voice={voice}
                  onSendVoice={sendVoice}
                  onSendMedia={sendMedia}
                  editing={Boolean(editing)}
                  onEscape={cancelBanner}
                  banner={
                    editing || replyTo ? (
                      <div className={'compose-banner' + (editing ? ' edit' : '')}>
                        <div>
                          <b>
                            {editing
                              ? '✏️ Edit message'
                              : `↩ Replying to ${replyTo.sender_id === me.id ? 'yourself' : nameOf(replyTo.sender_id, replyTo.sender_name)}`}
                          </b>
                          <span>{shortText(editing || replyTo)}</span>
                        </div>
                        <button type="button" onClick={cancelBanner} title="Cancel (Esc)">
                          ✕
                        </button>
                      </div>
                    ) : null
                  }
                />
              )}

              {dragging && <div className="drop-overlay">📎 Drop files here</div>}
            </>
          )}
        </main>

        {selected && showMedia && (
          <MediaPanel user={selected} messages={messages} onOpenImage={openImage} onClose={() => setShowMedia(false)} />
        )}
        {isGroup && showInfo && (
          <GroupInfoPanel
            nameOf={nameOf}
            group={active}
            members={members}
            me={me}
            online={online}
            people={users}
            contacts={contactsApi}
            onClose={() => setShowInfo(false)}
            onLeave={leaveGroup}
            onToggleMute={() => updateSettings(active, { muted: !active.muted })}
            onToggleArchive={() => updateSettings(active, { archived: !active.archived })}
            onClearChat={() => clearChat(active)}
            onDisappearing={() => setShowDisappearing(true)}
            onSounds={() => setSoundsFor('chat')}
            onError={setFileError}
          />
        )}
        {selected && !isGroup && showInfo && (
          <UserInfoPanel
            key={active.key}
            onRename={(nickname) => updateSettings(active, { nickname })}
            user={active}
            online={online.has(active.id)}
            lastSeen={lastSeenText(active.last_seen)}
            onClose={() => setShowInfo(false)}
            onToggleMute={() => updateSettings(active, { muted: !active.muted })}
            onToggleArchive={() => updateSettings(active, { archived: !active.archived })}
            onToggleBlock={() => toggleBlock(active)}
            onDeleteChat={() => deleteChat(active)}
            onClearChat={() => clearChat(active)}
            onDisappearing={() => setShowDisappearing(true)}
            onSounds={() => setSoundsFor('chat')}
          />
        )}
        {together.session && (
          <TogetherScreen
            t={together}
            me={me.id}
            peerName={nameOf(together.session.peer.id, together.session.peer.name)}
            onSendDrawing={(file) => {
              const { id } = together.session.peer;
              return sendDoodle(file, chats.find((c) => c.key === chatKey('user', id)));
            }}
            onNotice={showTogetherNotice}
          />
        )}
        {together.invite && (
          <TogetherInvite
            invite={together.invite}
            name={
              lockedChats.some((c) => c.key === chatKey('user', together.invite.from))
                ? 'Someone in your locked chats'
                : nameOf(together.invite.from, together.invite.name)
            }
            onAccept={together.accept}
            onDecline={together.decline}
          />
        )}
        {/* Call ni screen (aavto / jato / chalu) + nano sandesh */}
        <GroupCallScreen
          g={groupCallApi}
          me={me}
          users={users}
          nameOf={nameOf}
          messages={callMessages}
          onReply={quickReply}
        />
        <CallScreen
          c={callApi}
          peer={callApi.call ? users.find((u) => u.id === callApi.call.peerId) : null}
          messages={callMessages}
          onReply={quickReply}
        />
        {callNotice && <div className="call-notice">{callNotice}</div>}
        {soundsFor === 'app' && <SoundModal app={profile} onChange={updateAppSounds} onClose={() => setSoundsFor(null)} />}
        {soundsFor === 'chat' && active && (
          <SoundModal
            chat={active}
            app={profile}
            onChange={(changes) => updateSettings(active, changes)}
            onClose={() => setSoundsFor(null)}
          />
        )}
        {selected && showChatTheme && (
          <ChatThemeModal
            chatName={active.name}
            value={wallpapers[selected.key] || 'default'}
            onChange={(w) => setChatWallpaper(selected.key, w)}
            onClose={() => setShowChatTheme(false)}
          />
        )}
        {selected && showDisappearing && (
          <DisappearingModal
            chatName={active.name}
            isGroup={isGroup}
            value={active.disappear_seconds || 0}
            onSave={(seconds) => setDisappearing(active, seconds)}
            onClose={() => setShowDisappearing(false)}
          />
        )}
        {selected && showSchedule && (
          <ScheduleModal
            chatName={active.name}
            text={text}
            onSchedule={scheduleMessage}
            onClose={() => setShowSchedule(false)}
          />
        )}
        {selected && showScheduledList && (
          <ScheduledListModal
            items={scheduled}
            onCancel={cancelScheduled}
            onClose={() => setShowScheduledList(false)}
          />
        )}
        {isGroup && showPollModal && <PollModal onCreate={createPoll} onClose={() => setShowPollModal(false)} />}
        {isGroup && showChecklistModal && (
          <ChecklistModal onCreate={createChecklist} onClose={() => setShowChecklistModal(false)} />
        )}
        {isGroup && showEventModal && <EventModal onCreate={createEvent} onClose={() => setShowEventModal(false)} />}
        {reportMsg && (
          <ReportModal
            message={reportMsg}
            onReport={(reason) => reportMessage(reportMsg, reason)}
            onClose={() => setReportMsg(null)}
          />
        )}
        {selected && showDoodle && <DoodleModal onSend={sendDoodle} onClose={() => setShowDoodle(false)} />}
        {showStatus && (
          <StatusModal
            profile={profile || me}
            onSave={saveStatus}
            onClear={clearStatus}
            onClose={() => setShowStatus(false)}
          />
        )}
        {remindMsg && (
          <RemindModal
            message={remindMsg}
            onSave={(at) => saveReminder(remindMsg, at)}
            onRemove={() => removeReminder(remindMsg)}
            onClose={() => setRemindMsg(null)}
          />
        )}
        {pinPrompt && (
          <PinModal
            mode={pinPrompt.mode}
            hasPin={hasLockPin}
            title={pinPrompt.title}
            note={pinPrompt.note}
            submitLabel={pinPrompt.submitLabel}
            onSubmit={pinPrompt.onSubmit}
            onClose={() => setPinPrompt(null)}
          />
        )}
        {playingEffect && (
          <EffectOverlay key={playingEffect.id} effect={playingEffect.effect} onDone={() => setPlayingEffect(null)} />
        )}
        {viewOnceUrl && <ViewOnceViewer url={viewOnceUrl} onClose={() => setViewOnceUrl(null)} />}
        {birthdayToast && (
          <div className="reminder-toast birthday-toast" role="status">
            <span>
              {birthdayToast.mine ? (
                <b>🎂 Happy birthday, {me.name}! 🎉</b>
              ) : (
                <>
                  🎂 Today is <b>{birthdayToast.users.map((u) => u.name).join(', ')}</b>&apos;s birthday!
                </>
              )}
            </span>
            {!birthdayToast.mine &&
              birthdayToast.users.slice(0, 2).map((u) => (
                <button key={u.id} type="button" onClick={() => wishBirthday(u)}>
                  Wish {birthdayToast.users.length > 1 ? u.name : ''}
                </button>
              ))}
            <button type="button" className="muted" onClick={() => setBirthdayToast(null)} aria-label="Dismiss">
              ✕
            </button>
          </div>
        )}
        {reminderToast && (
          <div className="reminder-toast" role="status">
            <span>
              {reminderToast.label ? '📅' : '🔔'} <b>{reminderToast.label || 'Reminder'}:</b>{' '}
              {lockedChats.some((c) => c.type === reminderToast.chat.type && c.id === reminderToast.chat.id)
                ? 'In your locked chats'
                : reminderToast.message.event?.title || shortText(reminderToast.message)}
            </span>
            <button type="button" onClick={() => openReminder(reminderToast)}>
              Open
            </button>
            <button type="button" className="muted" onClick={() => setReminderToast(null)} aria-label="Dismiss">
              ✕
            </button>
          </div>
        )}
        {infoMsg && <MessageInfoModal message={infoMsg} nameOf={nameOf} onClose={() => setInfoMsg(null)} />}
        {showProfile && (
          <ProfileModal profile={profile || me} onClose={() => setShowProfile(false)} onSaved={setProfile} />
        )}
        {showSecurity && (
          <SecurityModal
            profile={profile}
            onProfile={setProfile}
            onClose={() => setShowSecurity(false)}
            onSession={onSession}
          />
        )}
        {lightboxIndex !== null && images[lightboxIndex] && (
          <Lightbox
            images={images.map((m) => ({ name: m.file_name, url: fileUrl(m.file_url) }))}
            index={lightboxIndex}
            onChange={setLightboxIndex}
            onClose={() => setLightboxIndex(null)}
          />
        )}
        {forwardMsg && (
          <ForwardModal message={forwardMsg} chats={chats} onClose={() => setForwardMsg(null)} onSend={forward} />
        )}
        {deleteTargets && (
          <DeleteModal
            messages={deleteTargets}
            meId={me.id}
            onClose={() => setDeleteTargets(null)}
            onDelete={confirmDelete}
          />
        )}
        {showCreateGroup && (
          <CreateGroupModal users={contacts} onClose={() => setShowCreateGroup(false)} onCreated={onGroupCreated} />
        )}
      </div>
    </>
  );
}

export default Chat;
