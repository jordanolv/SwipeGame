// Game types from RAWG API
export interface Game {
  id: number;
  name: string;
  slug: string;
  background_image: string;
  rating: number;
  metacritic: number | null;
  platforms: GamePlatform[];
  genres: Genre[];
  short_screenshots: Screenshot[];
  description_raw?: string;
  playtime: number;
  esrb_rating?: {
    name: string;
  };
}

export interface GamePlatform {
  platform: {
    id: number;
    name: string;
    slug: string;
  };
}

export interface Genre {
  id: number;
  name: string;
  slug: string;
}

export interface Screenshot {
  id: number;
  image: string;
}

// Filter types
export type PlatformFilter = 'pc' | 'playstation' | 'xbox' | 'nintendo' | 'mobile' | 'all';
export type PriceFilter = 'free' | 'paid' | 'all';
export type PlayersFilter = 'solo' | 'multiplayer' | 'coop' | 'all';

export interface RoomFilters {
  platforms?: PlatformFilter[];
  genres?: string[];
  players?: PlayersFilter;
  price?: PriceFilter;
}

// Room types
export interface Room {
  roomId: string;
  creatorId: string; // Le leader actuel (peut changer)
  participants: Participant[];
  filters: RoomFilters;
  matchThreshold: number; // Pourcentage de votes requis pour un match (0-100), par défaut 100
  currentGameIndex: number;
  games: Game[];
  votes: Record<number, Record<string, boolean>>; // gameId -> userId -> vote
  matched: boolean;
  matchedGame: Game | null;
  status: 'waiting' | 'playing' | 'finished';
  createdAt: number;
}

export interface Participant {
  id: string;
  username: string;
  isCreator: boolean;
  isReady: boolean;
  connectedAt: number;
}

// Socket event types
export interface ServerToClientEvents {
  'room-created': (data: { roomId: string; room: Room }) => void;
  'room-joined': (data: { room: Room; participant: Participant }) => void;
  'participant-joined': (participant: Participant) => void;
  'participant-left': (participantId: string) => void;
  'session-started': (data: { games: Game[] }) => void;
  'vote-registered': (data: { gameId: number; votesCount: number; totalParticipants: number }) => void;
  'match-found': (game: Game) => void;
  'next-game': (game: Game) => void;
  'no-match-found': (data: { topGames: Array<{ game: Game; votes: number }> }) => void;
  'session-reset': (data: { room: Room }) => void;
  'room-settings-updated': (data: { room: Room }) => void;
  'creator-changed': (data: { newCreatorId: string; room: Room }) => void;
  'error': (message: string) => void;
}

export interface ClientToServerEvents {
  'create-room': (data: { username: string; filters?: RoomFilters }, callback: (response: { success: boolean; roomId?: string; error?: string }) => void) => void;
  'join-room': (data: { roomId: string; username: string }, callback: (response: { success: boolean; room?: Room; error?: string }) => void) => void;
  'get-room-games': (roomId: string, callback: (response: { success: boolean; games?: Game[]; totalParticipants?: number; error?: string }) => void) => void;
  'start-session': (roomId: string) => void;
  'reset-session': (roomId: string, callback?: (response: { success: boolean; error?: string }) => void) => void;
  'update-room-settings': (data: { roomId: string; filters?: RoomFilters; matchThreshold?: number }, callback: (response: { success: boolean; room?: Room; error?: string }) => void) => void;
  'transfer-leadership': (data: { roomId: string; newLeaderId: string }, callback?: (response: { success: boolean; error?: string }) => void) => void;
  'vote': (data: { roomId: string; gameId: number; vote: boolean }) => void;
  'leave-room': (roomId: string) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  userId: string;
  username: string;
  roomId?: string;
}
