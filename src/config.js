// Aakhi app nu config ek j jagya e. Values .env mathi aave (REACT_APP_ thi sharu thata naam).
// Biji file o process.env direct na vaapre, aa file mathi import kare.

// Chhelle "/" hoy to kadhi nakho, jethi `${API_URL}/api/...` ma "//" na thay
const trimSlash = (url) => url.replace(/\/+$/, '');

// ---------- API / Backend Server ----------
// REACT_APP_DEV_URL khali hoy to "same origin": React je address par khule e j backend.
// Live (build) ma aam j: backend j React serve kare, etle tunnel no link badlay to pan kai badalvanu nahi.
export const API_URL = trimSlash(process.env.REACT_APP_DEV_URL || '');

// ---------- Socket.IO ----------
// Khali = page nu potanu address (socket.io pote samje)
export const SOCKET_URL = trimSlash(process.env.REACT_APP_SOCKET_URL || API_URL) || undefined;

// ---------- Storage ----------
export const SESSION_KEY = process.env.REACT_APP_SESSION_KEY || 'session';

// ---------- File Upload ----------
// Backend na MAX_FILE_SIZE_MB jetlu j rakho
export const MAX_FILE_SIZE_MB = Number(process.env.REACT_APP_MAX_FILE_SIZE_MB) || 10;

// Ek vaar ma vadhu ma vadhu ketli file mokli shakay
export const MAX_FILES = Number(process.env.REACT_APP_MAX_FILES) || 10;

// Potano message ketla minute sudhi edit kari shakay (backend na MESSAGE_EDIT_MINUTES jetlu j). 0 = hammesha.
export const MESSAGE_EDIT_MINUTES = Math.max(Number(process.env.REACT_APP_MESSAGE_EDIT_MINUTES ?? 0) || 0, 0);

// Delete karya pachhi ketla second sudhi "Undo" kari shakay
export const DELETE_UNDO_SECONDS = Number(process.env.REACT_APP_DELETE_UNDO_SECONDS) || 5;
