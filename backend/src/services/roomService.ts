import { nanoid } from 'nanoid';
import { MatchModel } from '../models/Match.js';
import { RoomModel } from '../models/Room.js';
import type { Game, Participant, Room, RoomFilters } from '../types/index.js';

class RoomService {
  async createRoom(creatorId: string, username: string, filters?: RoomFilters): Promise<Room> {
    const roomId = nanoid(6).toUpperCase();

    const creator: Participant = {
      id: creatorId,
      username,
      isCreator: true,
      isReady: false,
      connectedAt: Date.now()
    };

    const room = await RoomModel.create({
      roomId,
      creatorId,
      participants: [creator],
      filters: filters || {},
      currentGameIndex: 0,
      games: [],
      votes: new Map(),
      matched: false,
      matchedGame: null,
      status: 'waiting'
    });

    const roomObj = room.toObject();
    return {
      ...roomObj,
      roomId: room.roomId,
      participants: room.participants as any,
      games: room.games as any
    } as unknown as Room;
  }

  async joinRoom(roomId: string, userId: string, username: string) {
    const room = await RoomModel.findOne({ roomId });

    if (!room) {
      return { success: false, error: 'Room not found' };
    }

    if (room.status === 'playing') {
      return { success: false, error: 'Game already started' };
    }

    const existingParticipant = room.participants.find((p: any) => p.id === userId);
    if (existingParticipant) {
      return { success: true, room: room.toObject() as unknown as Room, participant: existingParticipant };
    }

    const participant: Participant = {
      id: userId,
      username,
      isCreator: false,
      isReady: false,
      connectedAt: Date.now()
    };

    room.participants.push(participant as any);
    await room.save();

    return { success: true, room: room.toObject() as unknown as Room, participant };
  }

  async leaveRoom(roomId: string, userId: string): Promise<boolean> {
    const room = await RoomModel.findOne({ roomId });
    if (!room) return false;

    room.participants = room.participants.filter((p: any) => p.id !== userId) as any;

    if (room.participants.length === 0) {
      await RoomModel.deleteOne({ roomId });
      return true;
    }

    if (userId === room.creatorId && room.participants.length > 0) {
      room.creatorId = (room.participants[0] as any).id;
      (room.participants[0] as any).isCreator = true;
    }

    await room.save();
    return true;
  }

  async getRoom(roomId: string): Promise<Room | undefined> {
    const room = await RoomModel.findOne({ roomId });
    if (!room) return undefined;
    return room.toObject() as unknown as Room;
  }

  async setGames(roomId: string, games: Game[]): Promise<boolean> {
    const room = await RoomModel.findOne({ roomId });
    if (!room) return false;

    room.games = games as any;
    room.status = 'playing';
    room.currentGameIndex = 0;
    await room.save();

    return true;
  }

  async registerVote(roomId: string, userId: string, gameId: number, vote: boolean) {
    const room = await RoomModel.findOne({ roomId });
    if (!room) return { success: false };

    const gameIdStr = String(gameId);
    const votes = room.votes as any;
    if (!votes.has(gameIdStr)) {
      votes.set(gameIdStr, new Map());
    }

    votes.get(gameIdStr).set(userId, vote);
    room.votes = votes;

    const votesForGame = votes.get(gameIdStr);
    const votesCount = votesForGame.size;
    const allVoted = votesCount === room.participants.length;
    const allVotedYes = allVoted && (Array.from(votesForGame.values()) as boolean[]).every(v => v === true);

    await room.save();

    return {
      success: true,
      votesCount,
      allVoted,
      allVotedYes
    };
  }

  async setMatchedGame(roomId: string, game: Game): Promise<boolean> {
    const room = await RoomModel.findOne({ roomId });
    if (!room) return false;

    room.matched = true;
    room.matchedGame = game as any;
    room.status = 'finished';
    await room.save();

    // Sauvegarder dans l'historique des matchs
    await MatchModel.create({
      roomId,
      gameName: game.name,
      gameId: game.id,
      gameImage: game.background_image,
      participants: room.participants.map((p: any) => p.username)
    });

    return true;
  }

  async nextGame(roomId: string): Promise<Game | null> {
    const room = await RoomModel.findOne({ roomId });
    if (!room) return null;

    room.currentGameIndex++;

    if (room.currentGameIndex >= room.games.length) {
      room.status = 'finished';
      await room.save();
      return null;
    }

    await room.save();
    return (room.games as any)[room.currentGameIndex];
  }

  async getTopVotedGames(roomId: string, limit: number = 5) {
    const room = await RoomModel.findOne({ roomId });
    if (!room) return [];

    const votes = room.votes as any;
    const gameVotes: { game: Game; votes: number }[] = [];

    for (const [gameIdStr, userVotes] of votes.entries()) {
      const gameId = parseInt(gameIdStr);
      const yesVotes = (Array.from(userVotes.values()) as boolean[]).filter(v => v === true).length;
      const game = (room.games as any).find((g: any) => g.id === gameId);
      if (game) {
        gameVotes.push({ game, votes: yesVotes });
      }
    }

    return gameVotes
      .sort((a, b) => b.votes - a.votes)
      .slice(0, limit);
  }

  // Récupérer l'historique des matchs
  async getMatchHistory(limit: number = 10) {
    const matches = await MatchModel.find()
      .sort({ createdAt: -1 })
      .limit(limit);

    return matches;
  }

  // Récupérer les matchs d'une room spécifique
  async getRoomMatches(roomId: string) {
    const matches = await MatchModel.find({ roomId })
      .sort({ createdAt: -1 });

    return matches;
  }

  // Statistiques globales
  async getStats() {
    const totalRooms = await RoomModel.countDocuments();
    const totalMatches = await MatchModel.countDocuments();
    const activeRooms = await RoomModel.countDocuments({ status: { $in: ['waiting', 'playing'] } });

    return {
      totalRooms,
      totalMatches,
      activeRooms
    };
  }

  async updateRoomSettings(roomId: string, filters?: RoomFilters): Promise<boolean> {
    const room = await RoomModel.findOne({ roomId });
    if (!room) return false;

    if (room.status === 'playing') {
      return false;
    }

    if (filters) {
      room.filters = filters;
    }

    await room.save();
    return true;
  }

  async resetSession(roomId: string): Promise<boolean> {
    const room = await RoomModel.findOne({ roomId });
    if (!room) return false;

    room.games = [];
    room.currentGameIndex = 0;
    room.votes = new Map() as any;
    room.matched = false;
    room.matchedGame = null;
    room.status = 'waiting';

    await room.save();
    return true;
  }

  async transferLeadership(roomId: string, currentLeaderId: string, newLeaderId: string): Promise<boolean> {
    const room = await RoomModel.findOne({ roomId });
    if (!room) return false;

    if (room.creatorId !== currentLeaderId) return false;

    const newLeader = room.participants.find((p: any) => p.id === newLeaderId);
    if (!newLeader) return false;

    const oldLeader = room.participants.find((p: any) => p.id === currentLeaderId);
    if (oldLeader) {
      (oldLeader as any).isCreator = false;
    }

    (newLeader as any).isCreator = true;
    room.creatorId = newLeaderId;

    await room.save();
    return true;
  }
}

export const roomService = new RoomService();
