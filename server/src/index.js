require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { initDB, pool } = require('./db');
const authRouter = require('./auth');
const roomsRouter = require('./rooms');
const { socketAuth } = require('./middleware');
const { embedMessage, askAssistant } = require('./rag');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true },
});

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());

app.use('/api/auth', authRouter);
app.use('/api/rooms', roomsRouter);

// Users list (for starting DMs)
app.get('/api/users', async (req, res) => {
  const { rows } = await pool.query(`SELECT id, username, avatar_url FROM users ORDER BY username`);
  res.json(rows);
});

// Socket.io
io.use(socketAuth);

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.user.userId}`);

  socket.on('join_room', (roomId) => {
    socket.join(roomId);
  });

  socket.on('leave_room', (roomId) => {
    socket.leave(roomId);
  });

  socket.on('send_message', async ({ roomId, content }) => {
    if (!content?.trim()) return;

    try {
      const { rows } = await pool.query(
        `INSERT INTO messages (room_id, user_id, content) VALUES ($1, $2, $3) RETURNING *`,
        [roomId, socket.user.userId, content]
      );
      const msgId = rows[0].id;

      const { rows: userRows } = await pool.query(
        `SELECT id, username, avatar_url FROM users WHERE id = $1`,
        [socket.user.userId]
      );

      const message = { ...rows[0], ...userRows[0], user_id: userRows[0].id };
      io.to(roomId).emit('new_message', message);

      // Async embedding — don't block the message delivery
      embedMessage(msgId, content).catch(console.error);

      // If message starts with @ai, trigger AI assistant
      if (content.trim().startsWith('@ai ')) {
        const question = content.replace('@ai ', '').trim();
        const answer = await askAssistant(roomId, question);
        const aiMessage = {
          id: `ai-${Date.now()}`,
          room_id: roomId,
          user_id: null,
          username: 'AI Assistant',
          content: answer,
          created_at: new Date().toISOString(),
          isAI: true,
        };
        // Save AI response to DB
        await pool.query(
          `INSERT INTO messages (room_id, content) VALUES ($1, $2)`,
          [roomId, `[AI]: ${answer}`]
        );
        io.to(roomId).emit('new_message', aiMessage);
      }
    } catch (err) {
      console.error('Message error:', err);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  socket.on('typing', ({ roomId }) => {
    socket.to(roomId).emit('user_typing', { userId: socket.user.userId });
  });

  socket.on('stop_typing', ({ roomId }) => {
    socket.to(roomId).emit('user_stop_typing', { userId: socket.user.userId });
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.user.userId}`);
  });
});

const PORT = process.env.PORT || 4000;

initDB().then(() => {
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
