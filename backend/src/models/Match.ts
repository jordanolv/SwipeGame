import mongoose, { Schema, Document } from 'mongoose';
import type { Game } from '../types/index.js';

export interface IMatch extends Document {
  roomId: string;
  gameName: string;
  gameId: number;
  gameImage: string;
  participants: string[];
  createdAt: Date;
}

const MatchSchema = new Schema<IMatch>({
  roomId: { type: String, required: true, index: true },
  gameName: { type: String, required: true },
  gameId: { type: Number, required: true },
  gameImage: { type: String },
  participants: [{ type: String }]
}, {
  timestamps: true
});

export const MatchModel = mongoose.model<IMatch>('Match', MatchSchema);
