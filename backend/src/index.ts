import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { Server as SocketIOServer } from 'socket.io';
import { createServer } from 'http';
import dotenv from 'dotenv';
import { setupSocketHandlers } from './socket/socketHandlers.js';
import { rawgService } from './services/rawgService.js';
import { connectDB } from './config/database.js';
import type { ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData } from './types/index.js';

dotenv.config();

// Connexion à MongoDB
await connectDB();

const app = new Hono();

app.use('/*', cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));

app.get('/', (c) => {
  return c.json({
    name: 'GameMatch API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/health',
      genres: '/api/genres'
    }
  });
});

app.get('/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/genres', async (c) => {
  try {
    const genres = await rawgService.getGenres();
    return c.json({ success: true, genres });
  } catch (error) {
    return c.json({ success: false, error: 'Failed to fetch genres' }, 500);
  }
});

const PORT = process.env.PORT || 3000;

const httpServer = createServer(app.fetch.bind(app) as any);

const io = new SocketIOServer<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(httpServer, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
    credentials: true
  }
});

setupSocketHandlers(io);

httpServer.listen(PORT, () => {
  console.log(`🚀 GameMatch Server running on port ${PORT}`);
  console.log(`📡 Socket.io ready for connections`);
  console.log(`🎮 RAWG API Key: ${process.env.RAWG_API_KEY ? '✓ Configured' : '✗ Missing'}`);
});
