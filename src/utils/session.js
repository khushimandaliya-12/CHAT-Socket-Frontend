import { SESSION_KEY as KEY } from '../config';

// Login pachhi { user, token } sessionStorage ma rahe.
// sessionStorage dar TAB nu alag, etle 2 tab ma 2 alag user thi login kari shako (testing mate saru).

export const getSession = () => JSON.parse(sessionStorage.getItem(KEY) || 'null');
export const saveSession = (session) => sessionStorage.setItem(KEY, JSON.stringify(session));
export const clearSession = () => sessionStorage.removeItem(KEY);
