import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
    }),
    { name: 'auth' }
  )
);

export const useChatStore = create((set, get) => ({
  rooms: [],
  activeRoomId: null,
  messages: {}, // roomId -> Message[]
  typingUsers: {}, // roomId -> Set of userIds

  setRooms: (rooms) => set({ rooms }),
  setActiveRoom: (roomId) => set({ activeRoomId: roomId }),

  addMessage: (roomId, message) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [roomId]: [...(state.messages[roomId] || []), message],
      },
    })),

  setMessages: (roomId, messages) =>
    set((state) => ({
      messages: { ...state.messages, [roomId]: messages },
    })),

  setTyping: (roomId, userId, isTyping) =>
    set((state) => {
      const current = new Set(state.typingUsers[roomId] || []);
      isTyping ? current.add(userId) : current.delete(userId);
      return { typingUsers: { ...state.typingUsers, [roomId]: current } };
    }),
}));
