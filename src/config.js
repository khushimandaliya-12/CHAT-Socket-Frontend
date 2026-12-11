// Aakhi app nu config ek j jagya e. Values .env mathi aave (REACT_APP_ thi sharu thata naam).
// Biji file o process.env direct na vaapre, aa file mathi import kare.

// Chhelle "/" hoy to kadhi nakho, jethi `${API_URL}/api/...` ma "//" na thay
const trimSlash = (url) => url.replace(/\/+$/, '');

// ---------- API / Backend Server ----------
export const API_URL = trimSlash(process.env.REACT_APP_DEV_URL || 'http://localhost:5000');

// ---------- Socket.IO ----------
export const SOCKET_URL = trimSlash(process.env.REACT_APP_SOCKET_URL || API_URL);

// ---------- Storage ----------
export const SESSION_KEY = process.env.REACT_APP_SESSION_KEY || 'session';
