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

export type PlatformFilter = 'pc' | 'playstation' | 'xbox' | 'nintendo' | 'mobile' | 'all';
export type PriceFilter = 'free' | 'paid' | 'all';
export type PlayersFilter = 'solo' | 'multiplayer' | 'coop' | 'all';

export interface RoomFilters {
  platforms?: PlatformFilter[];
  genres?: string[];
  players?: PlayersFilter;
  price?: PriceFilter;
  matchThreshold?: number; // Pourcentage de votes requis pour un match (0-100)
}

export interface Room {
  roomId: string;
  creatorId: string;
  participants: Participant[];
  filters: RoomFilters;
  matchThreshold: number; // Pourcentage de votes requis pour un match (0-100), par défaut 100
  currentGameIndex: number;
  games: Game[];
  votes: Record<number, Record<string, boolean>>;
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
