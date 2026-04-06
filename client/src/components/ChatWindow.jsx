import React, { useEffect, useRef, useState } from 'react';
import { useChatStore, useAuthStore } from '../store';
import { getSocket } from '../socket';
import api from '../api';
import MessageBubble from './MessageBubble';
import SearchBar from './SearchBar';

export default function ChatWindow() {
  const { activeRoomId, messages, setMessages, typingUsers } = useChatStore();
  const user = useAuthStore((s) => s.user);
  const [input, setInput] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const bottomRef = useRef(null);
  const typingTimeout = useRef(null);

  const roomMessages = messages[activeRoomId] || [];
  const typing = typingUsers[activeRoomId];

  useEffect(() => {
    if (!activeRoomId) return;
    const socket = getSocket();
    socket.emit('join_room', activeRoomId);

    api.get(`/rooms/${activeRoomId}/messages`).then(({ data }) => {
      setMessages(activeRoomId, data);
    });

    return () => socket.emit('leave_room', activeRoomId);
  }, [activeRoomId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !activeRoomId) return;
    const socket = getSocket();
    socket.emit('send_message', { roomId: activeRoomId, content: input.trim() });
    setInput('');
  };

  const handleTyping = (e) => {
    setInput(e.target.value);
    const socket = getSocket();
    socket.emit('typing', { roomId: activeRoomId });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit('stop_typing', { roomId: activeRoomId });
    }, 1500);
  };

  if (!activeRoomId) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500">
        Select a room to start chatting
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-4 py-3 border-b border-gray-700 flex items-center justify-between bg-gray-800">
        <h2 className="font-semibold">
          #{' '}
          {useChatStore.getState().rooms.find((r) => r.id === activeRoomId)?.name || 'Room'}
        </h2>
        <button
          onClick={() => setShowSearch(!showSearch)}
          className="text-sm text-gray-400 hover:text-white transition"
        >
          🔍 Search
        </button>
      </div>

      {showSearch && <SearchBar roomId={activeRoomId} />}

      <div className="flex-1 overflow-y-auto p-4 space-y-1">
        {roomMessages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} isOwn={msg.user_id === user?.id} />
        ))}
        {typing?.size > 0 && (
          <p className="text-xs text-gray-500 italic px-2">Someone is typing...</p>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} className="p-4 border-t border-gray-700 flex gap-2">
        <input
          className="flex-1 bg-gray-700 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Message... (type @ai <question> for AI assistant)"
          value={input}
          onChange={handleTyping}
        />
        <button
          type="submit"
          className="bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-xl transition font-medium"
        >
          Send
        </button>
      </form>
    </div>
  );
}
