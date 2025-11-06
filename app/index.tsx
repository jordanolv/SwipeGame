import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { socketService } from '@/services/socket';

export default function HomeScreen() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Connexion au serveur Socket.io au démarrage
    const socket = socketService.connect();

    socket.on('connect', () => {
      console.log('✅ Socket connected!');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('❌ Socket disconnected');
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
    };
  }, []);

  // Création directe de la room avec paramètres par défaut
  const handleCreateRoom = () => {
    if (!username.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer votre nom');
      return;
    }

    const socket = socketService.getSocket();

    // Paramètres par défaut
    const defaultFilters = {
      platforms: ['all'] as const,
      price: 'all' as const,
      matchThreshold: 100,
    };

    socket.emit('create-room', { username, filters: defaultFilters }, (response: { success: boolean; roomId?: string; error?: string }) => {
      if (response.success && response.roomId) {
        router.replace({
          pathname: '/lobby/[roomId]',
          params: { roomId: response.roomId, username }
        });
      } else {
        Alert.alert('Erreur', response.error || 'Impossible de créer la room');
      }
    });
  };

  // Navigation vers le lobby pour rejoindre une room
  const handleJoinRoom = () => {
    console.log('🟢 handleJoinRoom called');
    if (!username.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer votre nom');
      return;
    }
    if (!roomCode.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer le code de la room');
      return;
    }
    console.log('🟢 Navigating to lobby with:', { roomId: roomCode, username });
    router.push({
      pathname: '/lobby/[roomId]',
      params: { roomId: roomCode.toUpperCase(), username }
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>SwipeGame</Text>
        <Text style={styles.subtitle}>Trouve le jeu parfait avec tes amis</Text>
        <View style={styles.statusContainer}>
          <View style={[styles.statusDot, { backgroundColor: isConnected ? '#4ade80' : '#ef4444' }]} />
          <Text style={styles.statusText}>
            {isConnected ? 'Connecté' : 'Déconnecté'}
          </Text>
        </View>
      </View>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Ton nom"
          placeholderTextColor="#9ca3af"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="words"
        />

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleCreateRoom}
        >
          <Text style={styles.primaryButtonText}>Créer une Room</Text>
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OU</Text>
          <View style={styles.dividerLine} />
        </View>

        <TextInput
          style={styles.input}
          placeholder="Code de la room"
          placeholderTextColor="#9ca3af"
          value={roomCode}
          onChangeText={(text) => setRoomCode(text.toUpperCase())}
          autoCapitalize="characters"
          maxLength={6}
        />

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={handleJoinRoom}
        >
          <Text style={styles.secondaryButtonText}>Rejoindre une Room</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#94a3b8',
    marginBottom: 16,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    color: '#94a3b8',
    fontSize: 14,
  },
  form: {
    width: '100%',
  },
  input: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#ffffff',
    marginBottom: 16,
  },
  primaryButton: {
    backgroundColor: '#6366f1',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 24,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#6366f1',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#6366f1',
    fontSize: 18,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#334155',
  },
  dividerText: {
    color: '#64748b',
    paddingHorizontal: 16,
    fontSize: 14,
    fontWeight: '600',
  },
});
