import { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { socketService } from '@/services/socket';
import type { Game } from '@/types';

export default function MatchScreen() {
  const router = useRouter();
  const { 
    roomId, 
    matched, 
    gameId, 
    gameName, 
    gameImage, 
    gameRating, 
    gameMetacritic 
  } = useLocalSearchParams<{ 
    roomId: string; 
    matched: string; 
    gameId?: string;
    gameName?: string;
    gameImage?: string;
    gameRating?: string;
    gameMetacritic?: string;
  }>();

  const [matchedGame, setMatchedGame] = useState<Game | null>(null);
  const [topGames, setTopGames] = useState<Array<{ game: Game; votes: number }>>([]);

  const isMatched = matched === 'true';

  useEffect(() => {
    const socket = socketService.getSocket();

    // Si on a les données du jeu dans les params, les utiliser directement
    if (isMatched && gameId && gameName) {
      console.log('🎮 Using game data from params:', gameName);
      const game: Game = {
        id: parseInt(gameId),
        name: gameName,
        slug: '',
        background_image: gameImage || '',
        rating: parseFloat(gameRating || '0'),
        metacritic: gameMetacritic ? parseInt(gameMetacritic) : null,
        platforms: [],
        genres: [],
        short_screenshots: [],
        playtime: 0,
      };
      setMatchedGame(game);
      
      // Écouter aussi l'événement socket pour récupérer les données complètes (genres, platforms, etc.)
      socket.on('match-found', (fullGame: Game) => {
        console.log('🎮 Full game data received from socket:', fullGame.name);
        // Mettre à jour avec les données complètes si disponibles
        if (fullGame.id === game.id) {
          setMatchedGame(fullGame);
        }
      });
      
      return () => {
        socket.off('match-found');
      };
    }

    // Sinon, écouter les événements socket (fallback)
    if (isMatched) {
      socket.on('match-found', (game: Game) => {
        console.log('🎮 Match found received from socket:', game.name);
        setMatchedGame(game);
      });
    } else {
      // Récupérer les jeux les plus votés
      socket.on('no-match-found', (data: { topGames: Array<{ game: Game; votes: number }> }) => {
        setTopGames(data.topGames);
      });
    }

    return () => {
      socket.off('match-found');
      socket.off('no-match-found');
    };
  }, [isMatched, gameId, gameName, gameImage, gameRating, gameMetacritic]);

  // Retour à l'accueil
  const handleBackHome = () => {
    const socket = socketService.getSocket();
    socket.emit('leave-room', roomId);
    router.replace('/');
  };

  // Nouvelle session
  const handleNewSession = () => {
    const socket = socketService.getSocket();
    socket.emit('reset-session', roomId, (response: { success: boolean; error?: string }) => {
      if (response.success) {
        router.replace({
          pathname: '/lobby/[roomId]',
          params: { roomId }
        });
      } else {
        console.error('Error resetting session:', response.error);
      }
    });
  };

  // Affichage du match trouvé
  if (isMatched && matchedGame) {
    const platforms = matchedGame.platforms
      ?.slice(0, 3)
      .map((p) => p.platform.name)
      .join(', ');

    return (
      <ScrollView style={styles.container}>
        <View style={styles.content}>
          <View style={styles.celebrationHeader}>
            <Text style={styles.celebrationEmoji}>🎉</Text>
            <Text style={styles.celebrationTitle}>MATCH TROUVÉ !</Text>
            <Text style={styles.celebrationSubtitle}>
              Tout le monde a swipé droite sur ce jeu
            </Text>
          </View>

          <View style={styles.gameCard}>
            <Image
              source={{ uri: matchedGame.background_image }}
              style={styles.gameImage}
              resizeMode="cover"
            />
            <View style={styles.gameInfo}>
              <Text style={styles.gameName}>{matchedGame.name}</Text>

              <View style={styles.gameRating}>
                <Text style={styles.ratingText}>⭐ {matchedGame.rating.toFixed(1)}</Text>
                {matchedGame.metacritic && (
                  <Text style={styles.metacriticText}>📊 {matchedGame.metacritic}</Text>
                )}
              </View>

              {platforms && (
                <Text style={styles.gamePlatforms}>{platforms}</Text>
              )}

              {matchedGame.genres && matchedGame.genres.length > 0 && (
                <View style={styles.genres}>
                  {matchedGame.genres.slice(0, 3).map((genre) => (
                    <View key={genre.id} style={styles.genreBadge}>
                      <Text style={styles.genreText}>{genre.name}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.primaryButton} onPress={handleNewSession}>
              <Text style={styles.primaryButtonText}>Nouvelle Session</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryButton} onPress={handleBackHome}>
              <Text style={styles.secondaryButtonText}>Retour à l'accueil</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  }

  // Affichage d'aucun match
  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.noMatchHeader}>
          <Text style={styles.noMatchEmoji}>😢</Text>
          <Text style={styles.noMatchTitle}>Aucun Match</Text>
          <Text style={styles.noMatchSubtitle}>
            Vous n'avez pas tous aimé le même jeu
          </Text>
        </View>

        {topGames.length > 0 && (
          <View style={styles.topGamesSection}>
            <Text style={styles.topGamesTitle}>Jeux les plus populaires</Text>
            {topGames.map(({ game, votes }, index) => (
              <View key={game.id} style={styles.topGameCard}>
                <Text style={styles.topGameRank}>#{index + 1}</Text>
                <Image
                  source={{ uri: game.background_image }}
                  style={styles.topGameImage}
                />
                <View style={styles.topGameInfo}>
                  <Text style={styles.topGameName} numberOfLines={2}>
                    {game.name}
                  </Text>
                  <Text style={styles.topGameVotes}>
                    {votes} vote{votes > 1 ? 's' : ''}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={styles.actions}>
          <TouchableOpacity style={styles.primaryButton} onPress={handleNewSession}>
            <Text style={styles.primaryButtonText}>Réessayer</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryButton} onPress={handleBackHome}>
            <Text style={styles.secondaryButtonText}>Retour à l'accueil</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  content: {
    padding: 24,
    paddingTop: 60,
  },
  celebrationHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  celebrationEmoji: {
    fontSize: 80,
    marginBottom: 16,
  },
  celebrationTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#10b981',
    marginBottom: 8,
  },
  celebrationSubtitle: {
    fontSize: 16,
    color: '#94a3b8',
    textAlign: 'center',
  },
  gameCard: {
    backgroundColor: '#1e293b',
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 32,
  },
  gameImage: {
    width: '100%',
    height: 250,
  },
  gameInfo: {
    padding: 24,
  },
  gameName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 12,
  },
  gameRating: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  ratingText: {
    fontSize: 18,
    color: '#fbbf24',
    fontWeight: '600',
  },
  metacriticText: {
    fontSize: 18,
    color: '#10b981',
    fontWeight: '600',
  },
  gamePlatforms: {
    fontSize: 16,
    color: '#94a3b8',
    marginBottom: 16,
  },
  genres: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genreBadge: {
    backgroundColor: '#334155',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  genreText: {
    fontSize: 14,
    color: '#e2e8f0',
    fontWeight: '600',
  },
  noMatchHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  noMatchEmoji: {
    fontSize: 80,
    marginBottom: 16,
  },
  noMatchTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ef4444',
    marginBottom: 8,
  },
  noMatchSubtitle: {
    fontSize: 16,
    color: '#94a3b8',
    textAlign: 'center',
  },
  topGamesSection: {
    marginBottom: 32,
  },
  topGamesTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#e2e8f0',
    marginBottom: 16,
  },
  topGameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    gap: 16,
  },
  topGameRank: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#6366f1',
    width: 40,
  },
  topGameImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  topGameInfo: {
    flex: 1,
  },
  topGameName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e2e8f0',
    marginBottom: 4,
  },
  topGameVotes: {
    fontSize: 14,
    color: '#94a3b8',
  },
  actions: {
    gap: 16,
  },
  primaryButton: {
    backgroundColor: '#6366f1',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButton: {
    padding: 18,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#6366f1',
    fontSize: 16,
    fontWeight: '600',
  },
});
