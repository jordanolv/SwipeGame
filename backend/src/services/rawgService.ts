import axios from 'axios';
import type { Game, RoomFilters, PlatformFilter } from '../types/index.js';
import { mockGames } from './mockGames.js';

const RAWG_API_BASE = 'https://api.rawg.io/api';

const PARENT_PLATFORM_IDS: Record<PlatformFilter, string> = {
  pc: '1',
  playstation: '2',
  xbox: '3',
  nintendo: '7',
  mobile: '4,8',
  all: ''
};

export class RAWGService {
  private getApiKey() {
    return process.env.RAWG_API_KEY;
  }

  async fetchGames(filters: RoomFilters, limit: number = 30): Promise<Game[]> {
    try {
      const params = this.buildQueryParams(filters, limit);

      const response = await axios.get(`${RAWG_API_BASE}/games`, {
        params: {
          key: this.getApiKey(),
          ...params
        }
      });

      return response.data.results as Game[];
    } catch (error) {
      console.warn('⚠️  RAWG API error, using mock games instead');
      return mockGames.slice(0, limit);
    }
  }

  async getGameDetails(gameId: number): Promise<Game> {
    try {
      const response = await axios.get(`${RAWG_API_BASE}/games/${gameId}`, {
        params: {
          key: this.getApiKey()
        }
      });

      return response.data as Game;
    } catch (error) {
      console.warn('⚠️  RAWG API error, using mock game');
      const mockGame = mockGames.find(g => g.id === gameId);
      if (!mockGame) throw new Error('Game not found');
      return mockGame;
    }
  }

  async getGenres() {
    try {
      const response = await axios.get(`${RAWG_API_BASE}/genres`, {
        params: {
          key: this.getApiKey()
        }
      });

      return response.data.results;
    } catch (error) {
      console.warn('⚠️  RAWG API error, using mock genres');
      return [
        { id: 4, name: 'Action', slug: 'action' },
        { id: 5, name: 'RPG', slug: 'role-playing-games-rpg' },
        { id: 3, name: 'Adventure', slug: 'adventure' },
        { id: 2, name: 'Shooter', slug: 'shooter' }
      ];
    }
  }

  private buildQueryParams(filters: RoomFilters, limit: number) {
    const params: any = {
      page_size: limit,
      ordering: '-rating,-metacritic',
      metacritic: '70,100'
    };

    if (filters.platforms && filters.platforms.length > 0 && !filters.platforms.includes('all')) {
      const parentPlatformIds = filters.platforms
        .map(p => PARENT_PLATFORM_IDS[p])
        .filter(Boolean)
        .join(',');

      if (parentPlatformIds) {
        params.parent_platforms = parentPlatformIds;
      }
    }

    if (filters.genres && filters.genres.length > 0) {
      params.genres = filters.genres.join(',');
    }

    if (filters.price === 'free') {
      params.tags = 'free-to-play';
    }

    return params;
  }

  async getPopularGames(limit: number = 30): Promise<Game[]> {
    try {
      const response = await axios.get(`${RAWG_API_BASE}/games`, {
        params: {
          key: this.getApiKey(),
          page_size: limit,
          ordering: '-rating',
          metacritic: '80,100',
          dates: '2020-01-01,2025-12-31'
        }
      });

      return response.data.results as Game[];
    } catch (error) {
      console.warn('⚠️  RAWG API error, using mock popular games');
      return mockGames.slice(0, limit);
    }
  }
}

export const rawgService = new RAWGService();
