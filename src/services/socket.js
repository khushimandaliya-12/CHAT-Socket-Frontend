import { io } from 'socket.io-client';
import { SOCKET_URL } from '../config';

// Aakhi app ma EK j socket connection rakhvu. Je component ne jarur hoy e aa file import kare.
// autoConnect: false -> login pachhi j connect karvanu (token sathe). App.js e kaam kare che.
const socket = io(SOCKET_URL, { autoConnect: false });

export default socket;
