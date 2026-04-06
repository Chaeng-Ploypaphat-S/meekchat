import React, { useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import { useChatStore, useAuthStore } from '../store';
import { getSocket, disconnectSocket } from '../socket';
import api from '../api';

export default function ChatPage() {
  const { setRooms, addMessage, setTyping } = useChatStore();
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    api.get('/rooms').then(({ data }) => setRooms(data));

    const socket = getSocket();

    socket.on('new_message', (message) => {
      addMessage(message.room_id, message);
    });

    socket.on('user_typing', ({ userId, roomId }) => {
      setTyping(roomId, userId, true);
      setTimeout(() => setTyping(roomId, userId, false), 2000);
    });

    return () => {
      socket.off('new_message');
      socket.off('user_typing');
    };
  }, []);

  return (
    <div className="flex h-screen">
      <Sidebar onLogout={() => { disconnectSocket(); logout(); }} />
      <ChatWindow />
    </div>
  );
}
