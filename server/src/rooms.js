const express = require('express');
const { pool } = require('./db');
const { authMiddleware } = require('./middleware');
const { semanticSearch } = require('./rag');

const router = express.Router();
router.use(authMiddleware);

// Get all rooms for current user
router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.id, r.name, r.is_direct, r.created_at
     FROM rooms r
     JOIN room_members rm ON r.id = rm.room_id
     WHERE rm.user_id = $1
     ORDER BY r.created_at DESC`,
    [req.user.userId]
  );
  res.json(rows);
});

// Create a room
router.post('/', async (req, res) => {
  const { name, memberIds = [] } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO rooms (name) VALUES ($1) RETURNING *`,
      [name]
    );
    const room = rows[0];
    const allMembers = [...new Set([req.user.userId, ...memberIds])];
    for (const uid of allMembers) {
      await client.query(`INSERT INTO room_members (room_id, user_id) VALUES ($1, $2)`, [room.id, uid]);
    }
    await client.query('COMMIT');
    res.json(room);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Get messages for a room
router.get('/:roomId/messages', async (req, res) => {
  const { roomId } = req.params;
  const { limit = 50, before } = req.query;

  let query = `
    SELECT m.id, m.content, m.created_at, u.id as user_id, u.username, u.avatar_url
    FROM messages m JOIN users u ON m.user_id = u.id
    WHERE m.room_id = $1
  `;
  const params = [roomId];

  if (before) {
    params.push(before);
    query += ` AND m.created_at < $${params.length}`;
  }

  query += ` ORDER BY m.created_at DESC LIMIT $${params.length + 1}`;
  params.push(limit);

  const { rows } = await pool.query(query, params);
  res.json(rows.reverse());
});

// Semantic search in a room
router.get('/:roomId/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query required' });
  const results = await semanticSearch(req.params.roomId, q);
  res.json(results);
});

module.exports = router;
