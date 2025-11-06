import { nanoid } from 'nanoid';
import type { Room, Participant, RoomFilters, Game } from '../types/index.js';

class RoomService {
  private rooms: Map<string, Room> = new Map();

  createRoom(creatorId: string, username: string, filters?: RoomFilters): Room {
    const roomId = nanoid(6).toUpperCase();
    const creator: Participant = {
      id: creatorId,
      username,
      isCreator: true,
      isReady: false,
      connectedAt: Date.now()
    };

    // Par défaut 100% si non spécifié, sinon utiliser la valeur du filtre
    const matchThreshold = filters?.matchThreshold ?? 100;

    const room: Room = {
      roomId,
      creatorId,
      participants: [creator],
      filters: filters || {},
      matchThreshold,
      currentGameIndex: 0,
      games: [],
      votes: {},
      matched: false,
      matchedGame: null,
      status: 'waiting',
      createdAt: Date.now()
    };

    this.rooms.set(roomId, room);
    return room;
  }

  joinRoom(roomId: string, userId: string, username: string) {
    const room = this.rooms.get(roomId);
    if (!room) return { success: false, error: 'Room not found' };
    if (room.status === 'playing') return { success: false, error: 'Game already started' };

    const existingParticipant = room.participants.find(p => p.id === userId);
    if (existingParticipant) {
      // Mettre à jour le flag isCreator si nécessaire
      existingParticipant.isCreator = existingParticipant.id === room.creatorId;
      return { success: true, room, participant: existingParticipant };
    }

    const participant: Participant = {
      id: userId,
      username,
      isCreator: false, // Le nouveau participant n'est jamais leader
      isReady: false,
      connectedAt: Date.now()
    };

    room.participants.push(participant);
    return { success: true, room, participant };
  }

  leaveRoom(roomId: string, userId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    room.participants = room.participants.filter(p => p.id !== userId);

    if (room.participants.length === 0) {
      this.rooms.delete(roomId);
      return true;
    }

    // Si le leader actuel quitte, transférer le leadership au premier participant disponible
    if (userId === room.creatorId && room.participants.length > 0) {
      room.creatorId = room.participants[0].id;
      this.updateCreatorFlags(room);
    }

    return true;
  }

  // Helper pour synchroniser les flags isCreator de tous les participants
  private updateCreatorFlags(room: Room): void {
    room.participants.forEach(participant => {
      participant.isCreator = participant.id === room.creatorId;
    });
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  setGames(roomId: string, games: Game[]): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    room.games = games;
    room.status = 'playing';
    room.currentGameIndex = 0;
    return true;
  }

  registerVote(roomId: string, userId: string, gameId: number, vote: boolean) {
    const room = this.rooms.get(roomId);
    if (!room) return { success: false };

    if (!room.votes[gameId]) room.votes[gameId] = {};
    room.votes[gameId][userId] = vote;

    const votesCount = Object.keys(room.votes[gameId]).length;
    const allVoted = votesCount === room.participants.length;
    const votes = Object.values(room.votes[gameId]);
    const yesVotes = votes.filter(v => v === true).length;
    const totalParticipants = room.participants.length;
    
    // Calculer le nombre minimum de votes "yes" requis selon le threshold
    const requiredYesVotes = Math.ceil((room.matchThreshold / 100) * totalParticipants);
    const allVotedYes = yesVotes >= requiredYesVotes;

    console.log(`   [registerVote] GameId: ${gameId}, UserId: ${userId}, Vote: ${vote}`);
    console.log(`   [registerVote] Votes for game ${gameId}:`, room.votes[gameId]);
    console.log(`   [registerVote] Votes count: ${votesCount}/${totalParticipants}, Yes votes: ${yesVotes}`);
    console.log(`   [registerVote] Match threshold: ${room.matchThreshold}%, Required yes votes: ${requiredYesVotes}, Match found: ${allVotedYes}`);

    return { success: true, votesCount, allVoted, allVotedYes };
  }

  setMatchedGame(roomId: string, game: Game): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    room.matched = true;
    room.matchedGame = game;
    room.status = 'finished';
    return true;
  }

  resetSession(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    
    // Réinitialiser les données de session mais garder les participants et les paramètres
    room.currentGameIndex = 0;
    room.games = [];
    room.votes = {};
    room.matched = false;
    room.matchedGame = null;
    room.status = 'waiting';
    
    return true;
  }

  updateRoomSettings(roomId: string, filters?: RoomFilters, matchThreshold?: number): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    
    // Ne peut modifier que si la session n'est pas en cours
    if (room.status === 'playing') return false;
    
    if (filters) {
      room.filters = { ...room.filters, ...filters };
    }
    
    if (matchThreshold !== undefined) {
      room.matchThreshold = matchThreshold;
    }
    
    return true;
  }

  transferLeadership(roomId: string, currentLeaderId: string, newLeaderId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    
    // Vérifier que l'utilisateur actuel est bien le leader
    if (room.creatorId !== currentLeaderId) return false;
    
    // Vérifier que le nouveau leader existe dans la room
    const newLeader = room.participants.find(p => p.id === newLeaderId);
    if (!newLeader) return false;
    
    // Vérifier qu'on ne se transfère pas à soi-même
    if (currentLeaderId === newLeaderId) return false;
    
    // Transférer le leadership
    room.creatorId = newLeaderId;
    this.updateCreatorFlags(room);
    
    return true;
  }

  nextGame(roomId: string): Game | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    room.currentGameIndex++;
    if (room.currentGameIndex >= room.games.length) {
      room.status = 'finished';
      return null;
    }
    return room.games[room.currentGameIndex];
  }

  getTopVotedGames(roomId: string, limit: number = 5) {
    const room = this.rooms.get(roomId);
    if (!room) return [];

    const gameVotes = Object.entries(room.votes).map(([gameId, votes]) => {
      const yesVotes = Object.values(votes).filter(v => v === true).length;
      const game = room.games.find(g => g.id === parseInt(gameId));
      return { game: game!, votes: yesVotes };
    });

    return gameVotes
      .filter(gv => gv.game)
      .sort((a, b) => b.votes - a.votes)
      .slice(0, limit);
  }

  cleanupOldRooms(): void {
    const now = Date.now();
    const MAX_AGE = 24 * 60 * 60 * 1000;
    for (const [roomId, room] of this.rooms.entries()) {
      if (now - room.createdAt > MAX_AGE) this.rooms.delete(roomId);
    }
  }
}

export const roomService = new RoomService();
setInterval(() => roomService.cleanupOldRooms(), 60 * 60 * 1000);
