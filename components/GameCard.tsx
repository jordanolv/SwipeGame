import { useRef } from 'react';
import { View, Text, Image, StyleSheet, Dimensions, Animated, PanResponder } from 'react-native';
import type { Game } from '@/types';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;

interface GameCardProps {
  game: Game;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}

export default function GameCard({ game, onSwipeLeft, onSwipeRight }: GameCardProps) {
  const position = useRef(new Animated.ValueXY()).current;
  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ['-10deg', '0deg', '10deg'],
    extrapolate: 'clamp',
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [0, SCREEN_WIDTH / 4],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const nopeOpacity = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 4, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  // Gestionnaire de swipe
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gesture) => {
        position.setValue({ x: gesture.dx, y: gesture.dy });
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > SWIPE_THRESHOLD) {
          swipeRight();
        } else if (gesture.dx < -SWIPE_THRESHOLD) {
          swipeLeft();
        } else {
          resetPosition();
        }
      },
    })
  ).current;

  // Animation swipe droite (like)
  const swipeRight = () => {
    Animated.timing(position, {
      toValue: { x: SCREEN_WIDTH + 100, y: 0 },
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      position.setValue({ x: 0, y: 0 });
      onSwipeRight();
    });
  };

  // Animation swipe gauche (nope)
  const swipeLeft = () => {
    Animated.timing(position, {
      toValue: { x: -SCREEN_WIDTH - 100, y: 0 },
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      position.setValue({ x: 0, y: 0 });
      onSwipeLeft();
    });
  };

  // Reset de la position
  const resetPosition = () => {
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      useNativeDriver: true,
    }).start();
  };

  // Récupérer les plateformes
  const platforms = game.platforms
    ?.slice(0, 3)
    .map((p) => p.platform.name)
    .join(', ');

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.card,
        {
          transform: [
            { translateX: position.x },
            { translateY: position.y },
            { rotate },
          ],
        },
      ]}
    >
      <Image
        source={{ uri: game.background_image }}
        style={styles.image}
        resizeMode="cover"
      />

      <Animated.View style={[styles.likeLabel, { opacity: likeOpacity }]}>
        <Text style={styles.likeLabelText}>LIKE</Text>
      </Animated.View>

      <Animated.View style={[styles.nopeLabel, { opacity: nopeOpacity }]}>
        <Text style={styles.nopeLabelText}>NOPE</Text>
      </Animated.View>

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {game.name}
        </Text>

        <View style={styles.meta}>
          <View style={styles.rating}>
            <Text style={styles.ratingText}>⭐ {game.rating.toFixed(1)}</Text>
            {game.metacritic && (
              <Text style={styles.metacriticText}>📊 {game.metacritic}</Text>
            )}
          </View>
          {platforms && (
            <Text style={styles.platforms} numberOfLines={1}>
              {platforms}
            </Text>
          )}
        </View>

        {game.genres && game.genres.length > 0 && (
          <View style={styles.genres}>
            {game.genres.slice(0, 3).map((genre) => (
              <View key={genre.id} style={styles.genreBadge}>
                <Text style={styles.genreText}>{genre.name}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: SCREEN_WIDTH - 48,
    height: '75%',
    backgroundColor: '#1e293b',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  image: {
    width: '100%',
    height: '60%',
  },
  info: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 12,
  },
  meta: {
    marginBottom: 12,
  },
  rating: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  ratingText: {
    fontSize: 16,
    color: '#fbbf24',
    fontWeight: '600',
  },
  metacriticText: {
    fontSize: 16,
    color: '#10b981',
    fontWeight: '600',
  },
  platforms: {
    fontSize: 14,
    color: '#94a3b8',
  },
  genres: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genreBadge: {
    backgroundColor: '#334155',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  genreText: {
    fontSize: 12,
    color: '#e2e8f0',
    fontWeight: '600',
  },
  likeLabel: {
    position: 'absolute',
    top: 50,
    right: 30,
    backgroundColor: '#10b981',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    transform: [{ rotate: '15deg' }],
    zIndex: 10,
  },
  likeLabelText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  nopeLabel: {
    position: 'absolute',
    top: 50,
    left: 30,
    backgroundColor: '#ef4444',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    transform: [{ rotate: '-15deg' }],
    zIndex: 10,
  },
  nopeLabelText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
});
