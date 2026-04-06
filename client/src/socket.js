import { io } from 'socket.io-client';
import { useAuthStore } from './store';

let socket = null;

export function getSocket() {
  if (!socket) {
    const token = useAuthStore.getState().token;
    socket = io('/', {
      auth: { token },
      autoConnect: true,
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
