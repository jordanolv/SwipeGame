import type { Server, Socket } from 'socket.io';
import { rawgService } from '../services/rawgService.js';
import { roomService } from '../services/roomService.js';
import type { ClientToServerEvents, InterServerEvents, ServerToClientEvents, SocketData } from '../types/index.js';

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
type TypedServer = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

export function setupSocketHandlers(io: TypedServer) {
  io.on('connection', (socket: TypedSocket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.on('create-room', async (data, callback) => {
      try {
        const { username, filters } = data;
        const userId = socket.id;

        const room = await roomService.createRoom(userId, username, filters);
        socket.data.userId = userId;
        socket.data.username = username;
        socket.data.roomId = room.roomId;

        await socket.join(room.roomId);

        callback({ success: true, roomId: room.roomId });
        socket.emit('room-created', { roomId: room.roomId, room });

        console.log(`Room created: ${room.roomId} by ${username}`);
      } catch (error) {
        console.error('Error creating room:', error);
        callback({ success: false, error: 'Failed to create room' });
      }
    });

    socket.on('join-room', async (data, callback) => {
      try {
        const { roomId, username } = data;
        const userId = socket.id;

        const result = await roomService.joinRoom(roomId, userId, username);

        if (!result.success) {
          callback({ success: false, error: result.error });
          return;
        }

        socket.data.userId = userId;
        socket.data.username = username;
        socket.data.roomId = roomId;

        await socket.join(roomId);

        callback({ success: true, room: result.room });
        socket.to(roomId).emit('participant-joined', result.participant!);

        console.log(`${username} joined room: ${roomId}`);
      } catch (error) {
        console.error('Error joining room:', error);
        callback({ success: false, error: 'Failed to join room' });
      }
    });

    socket.on('get-room-games', async (roomId, callback) => {
      try {
        const room = await roomService.getRoom(roomId);
        if (!room) {
          callback({ success: false, error: 'Room not found' });
          return;
        }

        callback({ success: true, games: room.games, totalParticipants: room.participants.length });
      } catch (error) {
        console.error('Error getting room games:', error);
        callback({ success: false, error: 'Failed to get games' });
      }
    });

    socket.on('start-session', async (roomId) => {
      try {
        const room = await roomService.getRoom(roomId);
        if (!room) {
          socket.emit('error', 'Room not found');
          return;
        }

        if (socket.data.userId !== room.creatorId) {
          socket.emit('error', 'Only the creator can start the session');
          return;
        }

        const games = await rawgService.fetchGames(room.filters, 30);
        await roomService.setGames(roomId, games);

        io.to(roomId).emit('session-started', { games });
        console.log(`Session started in room: ${roomId} with ${games.length} games`);
      } catch (error) {
        console.error('Error starting session:', error);
        socket.emit('error', 'Failed to start session');
      }
    });

    socket.on('vote', async (data) => {
      try {
        const { roomId, gameId, vote } = data;
        const userId = socket.data.userId;

        if (!userId) {
          socket.emit('error', 'User not authenticated');
          return;
        }

        const room = await roomService.getRoom(roomId);
        if (!room) {
          socket.emit('error', 'Room not found');
          return;
        }

        // Ignorer les votes si la room est déjà terminée ou a un match
        if (room.status === 'finished' || room.matched) {
          console.log(`⚠️ Room ${roomId} is already finished or matched, ignoring vote`);
          return;
        }

        const result = await roomService.registerVote(roomId, userId, gameId, vote);

        if (!result.success) {
          socket.emit('error', 'Failed to register vote');
          return;
        }

        console.log(`🗳️ Vote registered - Room: ${roomId}, Game: ${gameId}, User: ${userId}, Vote: ${vote}`);
        console.log(`   Votes: ${result.votesCount}/${room.participants.length}, AllVoted: ${result.allVoted}, AllVotedYes: ${result.allVotedYes}`);

        io.to(roomId).emit('vote-registered', {
          gameId,
          votesCount: result.votesCount!,
          totalParticipants: room.participants.length
        });

        // Vérifier d'abord si tous ont voté yes (match trouvé)
        if (result.allVotedYes) {
          console.log(`✅ All voted YES for game ${gameId}, searching for game...`);
          const matchedGame = room.games.find(g => g.id === gameId);
          console.log(`   Found game:`, matchedGame ? matchedGame.name : 'NOT FOUND');

          if (matchedGame) {
            await roomService.setMatchedGame(roomId, matchedGame);
            io.to(roomId).emit('match-found', matchedGame);
            console.log(`🎉 Match found in room ${roomId}: ${matchedGame.name}`);
            return;
          } else {
            console.log(`❌ Game ${gameId} not found in room games!`);
          }
        }

        // Si tous ont voté mais pas tous yes, passer au jeu suivant
        if (result.allVoted && !result.allVotedYes) {
          console.log(`➡️ All voted but not all yes, moving to next game...`);
          const nextGame = await roomService.nextGame(roomId);
          if (nextGame) {
            io.to(roomId).emit('next-game', nextGame);
            console.log(`   Next game: ${nextGame.name}`);
          } else {
            const topGames = await roomService.getTopVotedGames(roomId);
            io.to(roomId).emit('no-match-found', { topGames });
            console.log(`❌ No match found in room ${roomId} - no more games`);
          }
        }
      } catch (error) {
        console.error('Error processing vote:', error);
        socket.emit('error', 'Failed to process vote');
      }
    });

    socket.on('reset-session', async (roomId, callback) => {
      try {
        const room = await roomService.getRoom(roomId);
        if (!room) {
          callback?.({ success: false, error: 'Room not found' });
          return;
        }

        const participant = room.participants.find(p => p.id === socket.data.userId);
        if (!participant) {
          callback?.({ success: false, error: 'You are not in this room' });
          return;
        }

        if (room.participants.length < 2) {
          callback?.({ success: false, error: 'Need at least 2 participants to start a session' });
          return;
        }

        const success = await roomService.resetSession(roomId);
        if (success) {
          const updatedRoom = await roomService.getRoom(roomId);
          if (updatedRoom) {
            io.to(roomId).emit('session-reset', { room: updatedRoom });
            console.log(`Session reset in room: ${roomId} by ${socket.data.username}`);
            callback?.({ success: true });
          } else {
            callback?.({ success: false, error: 'Failed to reset session' });
          }
        } else {
          callback?.({ success: false, error: 'Failed to reset session' });
        }
      } catch (error) {
        console.error('Error resetting session:', error);
        callback?.({ success: false, error: 'Failed to reset session' });
      }
    });

    socket.on('update-room-settings', async (data, callback) => {
      try {
        const { roomId, filters } = data;
        const room = await roomService.getRoom(roomId);
        if (!room) {
          callback({ success: false, error: 'Room not found' });
          return;
        }

        if (socket.data.userId !== room.creatorId) {
          callback({ success: false, error: 'Only the leader can update settings' });
          return;
        }

        const success = await roomService.updateRoomSettings(roomId, filters);
        if (success) {
          const updatedRoom = await roomService.getRoom(roomId);
          if (updatedRoom) {
            io.to(roomId).emit('room-settings-updated', { room: updatedRoom });
            console.log(`Room settings updated in room: ${roomId}`);
            callback({ success: true, room: updatedRoom });
          } else {
            callback({ success: false, error: 'Failed to update settings' });
          }
        } else {
          callback({ success: false, error: 'Cannot update settings while session is playing' });
        }
      } catch (error) {
        console.error('Error updating room settings:', error);
        callback({ success: false, error: 'Failed to update settings' });
      }
    });

    socket.on('transfer-leadership', async (data, callback) => {
      try {
        const { roomId, newLeaderId } = data;
        const userId = socket.data.userId;
        const room = await roomService.getRoom(roomId);

        if (!room) {
          callback?.({ success: false, error: 'Room not found' });
          return;
        }

        if (userId !== room.creatorId) {
          callback?.({ success: false, error: 'Only the current leader can transfer leadership' });
          return;
        }

        const success = await roomService.transferLeadership(roomId, userId, newLeaderId);
        if (success) {
          const updatedRoom = await roomService.getRoom(roomId);
          if (updatedRoom) {
            io.to(roomId).emit('creator-changed', { newCreatorId: newLeaderId, room: updatedRoom });
            console.log(`Leadership transferred in room ${roomId} from ${socket.data.username} to ${newLeaderId}`);
            callback?.({ success: true });
          } else {
            callback?.({ success: false, error: 'Failed to transfer leadership' });
          }
        } else {
          callback?.({ success: false, error: 'Failed to transfer leadership' });
        }
      } catch (error) {
        console.error('Error transferring leadership:', error);
        callback?.({ success: false, error: 'Failed to transfer leadership' });
      }
    });

    socket.on('leave-room', async (roomId) => {
      await handleLeaveRoom(socket, roomId, io);
    });

    socket.on('disconnect', async () => {
      if (socket.data.roomId) {
        await handleLeaveRoom(socket, socket.data.roomId, io);
      }
      console.log(`Client disconnected: ${socket.id}`);
    });
  });
}

async function handleLeaveRoom(socket: TypedSocket, roomId: string, io?: TypedServer) {
  const userId = socket.data.userId;
  if (!userId) return;

  const room = await roomService.getRoom(roomId);
  const wasLeader = room && room.creatorId === userId;

  await roomService.leaveRoom(roomId, userId);
  socket.to(roomId).emit('participant-left', userId);
  socket.leave(roomId);

  // Si le leader a quitté, notifier du changement de leader
  if (wasLeader && room) {
    const updatedRoom = await roomService.getRoom(roomId);
    if (updatedRoom && updatedRoom.participants.length > 0) {
      io?.to(roomId).emit('creator-changed', { newCreatorId: updatedRoom.creatorId, room: updatedRoom });
      console.log(`Leadership transferred in room ${roomId} to ${updatedRoom.creatorId} (leader left)`);
    }
  }

  console.log(`${socket.data.username} left room: ${roomId}`);
}
