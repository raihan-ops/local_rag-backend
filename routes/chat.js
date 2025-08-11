import express from 'express';
import { retrieve, askOllama } from '../utils/storage.js';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { message, topK = 3 } = req.body;
    if (!message) return res.status(400).json({ error: 'No message' });

    if (!req.session.history) req.session.history = [];
    req.session.history.push({ role: 'user', content: message });

    const docs = await retrieve(message, topK);
    const reply = await askOllama(req.session.history, docs, message);

    req.session.history.push({ role: 'assistant', content: reply });

    res.json({ reply, retrieved: docs.map(d => ({ snippet: d.text.slice(0, 300), metadata: d.metadata })) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Chat error' });
  }
});

router.post('/reset', (req, res) => {
  req.session.history = [];
  res.json({ success: true });
});

export default router;
