const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Middleware для получения реального IP (учитывая прокси)
app.use((req, res, next) => {
  req.clientIp = req.headers['x-forwarded-for']?.split(',')[0].trim()
    || req.headers['x-real-ip']
    || req.ip
    || req.connection.remoteAddress
    || 'unknown';
  next();
});

// API маршруты (должны быть ДО static)
app.get('/api/talks', (req, res) => {
  const talks = db.prepare('SELECT * FROM talks ORDER BY votes DESC, created_at ASC').all();
  res.json(talks);
});

app.get('/api/talks/:id', (req, res) => {
  const talkId = parseInt(req.params.id);
  const talk = db.prepare('SELECT * FROM talks WHERE id = ?').get(talkId);
  if (!talk) {
    return res.status(404).json({ error: 'Доклад не найден' });
  }
  res.json(talk);
});

app.post('/api/talks/:id/vote', (req, res) => {
  const talkId = parseInt(req.params.id);
  const ipAddress = req.clientIp;

  const talk = db.prepare('SELECT * FROM talks WHERE id = ?').get(talkId);
  if (!talk) {
    return res.status(404).json({ error: 'Доклад не найден' });
  }

  try {
    db.prepare(`
      INSERT INTO votes (talk_id, ip_address) VALUES (?, ?)
    `).run(talkId, ipAddress);

    db.prepare(`
      UPDATE talks SET votes = votes + 1 WHERE id = ?
    `).run(talkId);

    const updatedTalk = db.prepare('SELECT * FROM talks WHERE id = ?').get(talkId);
    res.json({ success: true, votes: updatedTalk.votes, action: 'voted' });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE' || error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Вы уже голосовали за этот доклад' });
    }
    console.error('Ошибка голосования:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.delete('/api/talks/:id/vote', (req, res) => {
  const talkId = parseInt(req.params.id);
  const ipAddress = req.clientIp;

  const talk = db.prepare('SELECT * FROM talks WHERE id = ?').get(talkId);
  if (!talk) {
    return res.status(404).json({ error: 'Доклад не найден' });
  }

  const vote = db.prepare(`
    SELECT * FROM votes WHERE talk_id = ? AND ip_address = ?
  `).get(talkId, ipAddress);

  if (!vote) {
    return res.status(400).json({ error: 'Вы не голосовали за этот доклад' });
  }

  try {
    db.prepare(`
      DELETE FROM votes WHERE talk_id = ? AND ip_address = ?
    `).run(talkId, ipAddress);

    db.prepare(`
      UPDATE talks SET votes = MAX(0, votes - 1) WHERE id = ?
    `).run(talkId);

    const updatedTalk = db.prepare('SELECT * FROM talks WHERE id = ?').get(talkId);
    res.json({ success: true, votes: updatedTalk.votes, action: 'unvoted' });
  } catch (error) {
    console.error('Ошибка снятия голоса:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/talks/:id/voted', (req, res) => {
  const talkId = parseInt(req.params.id);
  const ipAddress = req.clientIp;

  const vote = db.prepare(`
    SELECT * FROM votes WHERE talk_id = ? AND ip_address = ?
  `).get(talkId, ipAddress);

  res.json({ voted: !!vote });
});

app.post('/api/talks', (req, res) => {
  const { title, speaker, description } = req.body;

  if (!title || !speaker) {
    return res.status(400).json({ error: 'Название и докладчик обязательны' });
  }

  try {
    const result = db.prepare(`
      INSERT INTO talks (title, speaker, description, votes)
      VALUES (?, ?, ?, 0)
    `).run(title.trim(), speaker.trim(), description?.trim() || '');

    const newTalk = db.prepare('SELECT * FROM talks WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newTalk);
  } catch (error) {
    console.error('Ошибка создания доклада:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Статика (после API маршрутов)
app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});
