import { io } from 'socket.io-client';

// Aakhi app ma EK j socket connection rakhvu. Je component ne jarur hoy e aa file import kare.
const socket = io('http://localhost:5000');

export default socket;
