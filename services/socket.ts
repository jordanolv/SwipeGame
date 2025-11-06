import { io, Socket } from 'socket.io-client';

const SOCKET_URL = __DEV__ ? 'http://10.70.4.156:3000' : 'https://your-production-url.com';

class SocketService {
  private socket: Socket | null = null;
  private userId: string | null = null;

  // Établit la connexion au serveur Socket.io
  connect() {
    if (this.socket?.connected) return this.socket;

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      timeout: 20000, // 20 secondes de timeout
    });

    this.socket.on('connect', () => {
      console.log('✅ Connected to server:', this.socket?.id);
      this.userId = this.socket?.id || null;
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
    });

    this.socket.on('error', (error: string) => {
      console.error('Socket error:', error);
    });

    this.socket.on('connect_error', (error: Error) => {
      console.error('❌ Connection error:', error.message);
    });

    this.socket.on('reconnect_attempt', (attemptNumber: number) => {
      console.log(`🔄 Attempting to reconnect... (${attemptNumber})`);
    });

    this.socket.on('reconnect', (attemptNumber: number) => {
      console.log(`✅ Reconnected after ${attemptNumber} attempts`);
    });

    this.socket.on('reconnect_failed', () => {
      console.error('❌ Failed to reconnect. Please check if the server is running.');
    });

    return this.socket;
  }

  // Déconnecte du serveur
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Récupère l'instance du socket
  getSocket() {
    if (!this.socket) return this.connect();
    return this.socket;
  }

  // Récupère l'ID utilisateur (socket.id)
  getUserId() {
    return this.userId;
  }

  // Vérifie si la connexion est active
  isConnected() {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();
