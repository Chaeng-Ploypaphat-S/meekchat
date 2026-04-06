import React, { useState, useEffect } from 'react';
import { useChatStore, useAuthStore } from '../store';
import api from '../api';

export default function Sidebar({ onLogout }) {
  const { rooms, setRooms, setActiveRoom, activeRoomId } = useChatStore();
  const user = useAuthStore((s) => s.user);
  const [showNewRoom, setShowNewRoom] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [users, setUsers] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);

  useEffect(() => {
    if (showNewRoom) api.get('/users').then(({ data }) => setUsers(data));
  }, [showNewRoom]);

  const createRoom = async () => {
    if (!roomName.trim()) return;
    const { data } = await api.post('/rooms', { name: roomName, memberIds: selectedUsers });
    setRooms([data, ...rooms]);
    setActiveRoom(data.id);
    setShowNewRoom(false);
    setRoomName('');
    setSelectedUsers([]);
  };

  return (
    <div className="w-64 bg-gray-800 flex flex-col border-r border-gray-700">
      <div className="p-4 border-b border-gray-700 flex items-center justify-between">
        <div>
          <p className="font-semibold">{user?.username}</p>
          <p className="text-xs text-gray-400">{user?.email}</p>
        </div>
        <button onClick={onLogout} className="text-xs text-gray-400 hover:text-red-400">
          Logout
        </button>
      </div>

      <div className="p-3 border-b border-gray-700">
        <button
          onClick={() => setShowNewRoom(!showNewRoom)}
          className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-lg py-1.5 text-sm font-medium transition"
        >
          + New Room
        </button>

        {showNewRoom && (
          <div className="mt-2 space-y-2">
            <input
              className="w-full bg-gray-700 rounded px-2 py-1 text-sm focus:outline-none"
              placeholder="Room name"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
            />
            <div className="max-h-32 overflow-y-auto space-y-1">
              {users
                .filter((u) => u.id !== user?.id)
                .map((u) => (
                  <label key={u.id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(u.id)}
                      onChange={(e) =>
                        setSelectedUsers(
                          e.target.checked
                            ? [...selectedUsers, u.id]
                            : selectedUsers.filter((id) => id !== u.id)
                        )
                      }
                    />
                    {u.username}
                  </label>
                ))}
            </div>
            <button
              onClick={createRoom}
              className="w-full bg-green-600 hover:bg-green-700 rounded py-1 text-sm transition"
            >
              Create
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {rooms.map((room) => (
          <button
            key={room.id}
            onClick={() => setActiveRoom(room.id)}
            className={`w-full text-left px-4 py-3 hover:bg-gray-700 transition ${
              activeRoomId === room.id ? 'bg-gray-700 border-l-2 border-indigo-500' : ''
            }`}
          >
            <p className="font-medium text-sm"># {room.name}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
