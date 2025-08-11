import express from 'express';
import cors from 'cors';
import session from 'express-session';
import uploadRouter from './routes/upload.js';
import chatRouter from './routes/chat.js';

const app = express();
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '10mb' }));

app.use(session({
  secret: 'replace-with-strong-secret',
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 3600000 }
}));

app.use('/api/upload', uploadRouter);
app.use('/api/chat', chatRouter);

const PORT = 5000;
app.listen(PORT, () => console.log(`Backend listening on http://localhost:${PORT}`));
