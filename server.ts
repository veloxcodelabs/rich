import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { dispatch } from './server/handlers.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

const apiPaths = [
  '/api/health',
  '/api/gemini/concierge',
  '/api/gemini/icebreaker',
  '/api/gemini/compatibility',
  '/api/gemini/date-planner',
  '/api/gemini/persona-chat',
  '/api/gemini/profile-polish',
];

for (const apiPath of apiPaths) {
  app.all(apiPath, async (req, res) => {
    const result = await dispatch(req.method, apiPath, req.body);
    res.status(result.status).json(result.body);
  });
}

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aura Privé server running on http://0.0.0.0:${PORT}`);
  });
}

start();
