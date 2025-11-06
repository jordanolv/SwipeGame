import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { socketService } from '@/services/socket';
import GameCard from '@/components/GameCard';
import type { Game } from '@/types';

export default function SwipeScreen() {
  const router = useRouter();
  const { roomId } = useLocalSearchParams<{ roomId: string }>();

  const [games, setGames] = useState<Game[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [votesCount, setVotesCount] = useState(0);
  const [totalParticipants, setTotalParticipants] = useState(0);
  const [hasVoted, setHasVoted] = useState(false);

  useEffect(() => {
    const socket = socketService.getSocket();

    // Récupérer les jeux de la room au chargement
    socket.emit('get-room-games', roomId, (response: any) => {
      if (response.success && response.games) {
        console.log('🎮 Loaded', response.games.length, 'games from room');
        setGames(response.games);
        setTotalParticipants(response.totalParticipants || 0);
        setHasVoted(false); // Réinitialiser le flag
      } else {
        console.error('❌ Failed to load games:', response.error);
      }
    });

    // Recevoir les jeux au démarrage (si on arrive pendant le start)
    socket.on('session-started', ({ games: receivedGames }: { games: Game[] }) => {
      console.log('🎮 Session started, updating games');
      setGames(receivedGames);
      setHasVoted(false); // Réinitialiser le flag
    });

    // Recevoir les votes
    socket.on('vote-registered', (data: { gameId: number; votesCount: number; totalParticipants: number }) => {
      setVotesCount(data.votesCount);
      setTotalParticipants(data.totalParticipants);
    });

    // Match trouvé !
    socket.on('match-found', (game: Game) => {
      console.log('🎉 Match found received:', game.name);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Passer directement le jeu dans les params pour éviter d'attendre l'événement
      router.replace({
        pathname: '/match/[roomId]',
        params: { 
          roomId, 
          matched: 'true', 
          gameId: game.id.toString(),
          gameName: game.name,
          gameImage: game.background_image || '',
          gameRating: game.rating?.toString() || '0',
          gameMetacritic: game.metacritic?.toString() || '',
        }
      });
    });

    // Passer au jeu suivant
    socket.on('next-game', (game: Game) => {
      setCurrentIndex((prev) => prev + 1);
      setVotesCount(0);
      setHasVoted(false); // Réinitialiser le flag de vote
    });

    // Aucun match trouvé
    socket.on('no-match-found', () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      router.replace({
        pathname: '/match/[roomId]',
        params: { roomId, matched: 'false' }
      });
    });

    return () => {
      socket.off('session-started');
      socket.off('vote-registered');
      socket.off('match-found');
      socket.off('next-game');
      socket.off('no-match-found');
    };
  }, [roomId]);

  // Vote pour le jeu actuel
  const handleVote = (vote: boolean) => {
    if (currentIndex >= games.length) return;
    if (hasVoted) {
      console.log('⚠️ Already voted for this game, ignoring');
      return; // Déjà voté pour ce jeu, ignorer
    }

    const currentGame = games[currentIndex];
    const socket = socketService.getSocket();

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    console.log(`🗳️ Voting for game ${currentGame.id} (${currentGame.name}): ${vote ? 'YES' : 'NO'}`);

    setHasVoted(true); // Marquer comme ayant voté
    socket.emit('vote', {
      roomId,
      gameId: currentGame.id,
      vote,
    });
  };

  // Swipe gauche = non
  const handleSwipeLeft = () => {
    handleVote(false);
  };

  // Swipe droite = oui
  const handleSwipeRight = () => {
    handleVote(true);
  };

  if (games.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Chargement des jeux...</Text>
      </View>
    );
  }

  if (currentIndex >= games.length) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>En attente des résultats...</Text>
      </View>
    );
  }

  const currentGame = games[currentIndex];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>GameMatch</Text>
        <Text style={styles.progress}>
          {currentIndex + 1} / {games.length}
        </Text>
        <View style={styles.votesContainer}>
          <View style={styles.votesBar}>
            <View
              style={[
                styles.votesProgress,
                { width: `${totalParticipants > 0 ? (votesCount / totalParticipants) * 100 : 0}%` }
              ]}
            />
          </View>
          <Text style={styles.votesText}>
            {votesCount} / {totalParticipants} votes
          </Text>
        </View>
      </View>

      <View style={styles.cardContainer}>
        <GameCard
          key={currentGame.id}
          game={currentGame}
          onSwipeLeft={handleSwipeLeft}
          onSwipeRight={handleSwipeRight}
        />
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.nopeButton]}
          onPress={handleSwipeLeft}
        >
          <Text style={styles.actionButtonText}>❌</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.likeButton]}
          onPress={handleSwipeRight}
        >
          <Text style={styles.actionButtonText}>✅</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    paddingTop: 60,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 8,
  },
  progress: {
    fontSize: 16,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 16,
  },
  votesContainer: {
    gap: 8,
  },
  votesBar: {
    height: 8,
    backgroundColor: '#1e293b',
    borderRadius: 4,
    overflow: 'hidden',
  },
  votesProgress: {
    height: '100%',
    backgroundColor: '#6366f1',
    borderRadius: 4,
  },
  votesText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
  },
  cardContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 32,
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  actionButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  nopeButton: {
    backgroundColor: '#ef4444',
  },
  likeButton: {
    backgroundColor: '#10b981',
  },
  actionButtonText: {
    fontSize: 32,
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 100,
  },
});
