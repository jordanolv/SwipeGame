import mongoose, { Schema, Document } from 'mongoose';
import type { Game, RoomFilters, Participant } from '../types/index.js';

export interface IRoom extends Document {
  roomId: string;
  creatorId: string;
  participants: Participant[];
  filters: RoomFilters;
  currentGameIndex: number;
  games: Game[];
  votes: Map<number, Map<string, boolean>>;
  matched: boolean;
  matchedGame: Game | null;
  status: 'waiting' | 'playing' | 'finished';
  createdAt: Date;
  updatedAt: Date;
}

const ParticipantSchema = new Schema({
  id: { type: String, required: true },
  username: { type: String, required: true },
  isCreator: { type: Boolean, default: false },
  isReady: { type: Boolean, default: false },
  connectedAt: { type: Number, required: true }
});

const GamePlatformSchema = new Schema({
  platform: {
    id: Number,
    name: String,
    slug: String
  }
});

const GenreSchema = new Schema({
  id: Number,
  name: String,
  slug: String
});

const ScreenshotSchema = new Schema({
  id: Number,
  image: String
});

const GameSchema = new Schema({
  id: { type: Number, required: true },
  name: { type: String, required: true },
  slug: String,
  background_image: String,
  rating: Number,
  metacritic: Number,
  platforms: [GamePlatformSchema],
  genres: [GenreSchema],
  short_screenshots: [ScreenshotSchema],
  description_raw: String,
  playtime: Number,
  esrb_rating: {
    name: String
  }
});

const RoomSchema = new Schema<IRoom>({
  roomId: { type: String, required: true, unique: true, index: true },
  creatorId: { type: String, required: true },
  participants: [ParticipantSchema],
  filters: {
    platforms: [String],
    genres: [String],
    players: String,
    price: String
  },
  currentGameIndex: { type: Number, default: 0 },
  games: [GameSchema],
  votes: { type: Map, of: Map, default: new Map() },
  matched: { type: Boolean, default: false },
  matchedGame: { type: GameSchema, default: null },
  status: {
    type: String,
    enum: ['waiting', 'playing', 'finished'],
    default: 'waiting'
  }
}, {
  timestamps: true
});

// Index pour nettoyage automatique des rooms expirées (après 24h)
RoomSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });

export const RoomModel = mongoose.model<IRoom>('Room', RoomSchema);
