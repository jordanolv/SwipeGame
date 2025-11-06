import { socketService } from '@/services/socket';
import type { Game, Participant, PlatformFilter, PriceFilter, Room, RoomFilters } from '@/types';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Modal, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const PLATFORMS: { label: string; value: PlatformFilter }[] = [
  { label: 'PC', value: 'pc' },
  { label: 'PlayStation', value: 'playstation' },
  { label: 'Xbox', value: 'xbox' },
  { label: 'Nintendo', value: 'nintendo' },
  { label: 'Mobile', value: 'mobile' },
  { label: 'Tous', value: 'all' },
];

const GENRES: { label: string; value: string }[] = [
  { label: 'Action', value: '4' },
  { label: 'Indie', value: '51' },
  { label: 'Aventure', value: '3' },
  { label: 'RPG', value: '5' },
  { label: 'Stratégie', value: '10' },
  { label: 'Shooter', value: '2' },
  { label: 'Casual', value: '40' },
  { label: 'Simulation', value: '14' },
  { label: 'Puzzle', value: '7' },
  { label: 'Arcade', value: '11' },
  { label: 'Plateforme', value: '83' },
  { label: 'Course', value: '1' },
  { label: 'Sport', value: '15' },
  { label: 'Combat', value: '6' },
];

const PRICES: { label: string; value: PriceFilter }[] = [
  { label: 'Gratuit', value: 'free' },
  { label: 'Payant', value: 'paid' },
  { label: 'Tous', value: 'all' },
];

const MATCH_THRESHOLDS = [50, 60, 70, 80, 90, 100];

export default function LobbyScreen() {
  const router = useRouter();
  const { roomId, username } = useLocalSearchParams<{ roomId: string; username: string }>();

  const [room, setRoom] = useState<Room | null>(null);
  const [isCreator, setIsCreator] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformFilter[]>(['all']);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [selectedPrice, setSelectedPrice] = useState<PriceFilter>('all');
  const [matchThreshold, setMatchThreshold] = useState<number>(100);

  useEffect(() => {
    const socket = socketService.getSocket();
    const userId = socketService.getUserId();

    // Rejoindre la room si pas déjà dedans
    if (!room) {
      socket.emit('join-room', { roomId, username }, (response: any) => {
        if (response.success && response.room) {
          setRoom(response.room);
          setIsCreator(response.room.creatorId === userId);
          // Initialiser les valeurs des paramètres avec les valeurs de la room
          setSelectedPlatforms(response.room.filters.platforms || ['all']);
          setSelectedGenres(response.room.filters.genres || []);
          setSelectedPrice(response.room.filters.price || 'all');
          setMatchThreshold(response.room.matchThreshold || 100);
        } else {
          Alert.alert('Erreur', response.error || 'Impossible de rejoindre la room');
          router.replace('/');
        }
      });
    }

    // Écouter les participants qui rejoignent
    socket.on('participant-joined', (participant: Participant) => {
      setRoom((prev) => {
        if (!prev) return prev;
        // Vérifier si le participant existe déjà pour éviter les doublons
        const exists = prev.participants.some(p => p.id === participant.id);
        if (exists) return prev;
        return { ...prev, participants: [...prev.participants, participant] };
      });
    });

    // Écouter les participants qui partent
    socket.on('participant-left', (participantId: string) => {
      setRoom((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          participants: prev.participants.filter((p) => p.id !== participantId),
        };
      });
    });

    // Écouter le démarrage de la session
    socket.on('session-started', ({ games }: { games: Game[] }) => {
      console.log('🎮 Session started! Received', games.length, 'games');
      console.log('🎮 Navigating to swipe screen...');
      router.replace({
        pathname: '/swipe/[roomId]',
        params: { roomId }
      });
    });

    // Écouter la réinitialisation de la session
    socket.on('session-reset', ({ room: updatedRoom }: { room: Room }) => {
      console.log('🔄 Session reset!');
      setRoom(updatedRoom);
      setIsCreator(updatedRoom.creatorId === userId);
      // Mettre à jour les valeurs locales
      setSelectedPlatforms(updatedRoom.filters.platforms || ['all']);
      setSelectedGenres(updatedRoom.filters.genres || []);
      setSelectedPrice(updatedRoom.filters.price || 'all');
      setMatchThreshold(updatedRoom.matchThreshold || 100);
    });

    // Écouter la mise à jour des paramètres
    socket.on('room-settings-updated', ({ room: updatedRoom }: { room: Room }) => {
      console.log('⚙️ Room settings updated!');
      setRoom(updatedRoom);
      setIsCreator(updatedRoom.creatorId === userId);
      // Mettre à jour les valeurs locales
      setSelectedPlatforms(updatedRoom.filters.platforms || ['all']);
      setSelectedGenres(updatedRoom.filters.genres || []);
      setSelectedPrice(updatedRoom.filters.price || 'all');
      setMatchThreshold(updatedRoom.matchThreshold || 100);
    });

    // Écouter le changement de leader
    socket.on('creator-changed', ({ newCreatorId, room: updatedRoom }: { newCreatorId: string; room: Room }) => {
      console.log('👑 Creator changed to:', newCreatorId);
      setRoom(updatedRoom);
      setIsCreator(updatedRoom.creatorId === userId);
    });

    return () => {
      socket.off('participant-joined');
      socket.off('participant-left');
      socket.off('session-started');
      socket.off('session-reset');
      socket.off('room-settings-updated');
      socket.off('creator-changed');
    };
  }, [roomId, username]);

  // Copier le code de la room
  const handleCopyCode = async () => {
    await Clipboard.setStringAsync(roomId);
    Alert.alert('Succès', 'Code copié dans le presse-papier !');
  };

  // Partager le code
  const handleShare = async () => {
    try {
      await Share.share({
        message: `Rejoins ma room GameMatch avec le code: ${roomId}`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  // Démarrer la session (créateur uniquement)
  const handleStartSession = () => {
    const socket = socketService.getSocket();
    socket.emit('start-session', roomId);
  };

  // Quitter la room
  const handleLeaveRoom = () => {
    const socket = socketService.getSocket();
    socket.emit('leave-room', roomId);
    router.replace('/');
  };

  // Transférer le leadership
  const handleTransferLeadership = (newLeaderId: string, newLeaderName: string) => {
    Alert.alert(
      'Transférer le leadership',
      `Donner le leadership à ${newLeaderName} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          style: 'default',
          onPress: () => {
            const socket = socketService.getSocket();
            socket.emit('transfer-leadership', { roomId, newLeaderId }, (response: any) => {
              if (response.success) {
                Alert.alert('Succès', `Le leadership a été transféré à ${newLeaderName}`);
              } else {
                Alert.alert('Erreur', response.error || 'Impossible de transférer le leadership');
              }
            });
          },
        },
      ]
    );
  };

  if (!room) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  // Ouvrir la modal settings
  const handleOpenSettings = () => {
    if (room) {
      setSelectedPlatforms(room.filters.platforms || ['all']);
      setSelectedGenres(room.filters.genres || []);
      setSelectedPrice(room.filters.price || 'all');
      setMatchThreshold(room.matchThreshold || 100);
      setShowSettingsModal(true);
    }
  };

  // Toggle selection des plateformes
  const togglePlatform = (platform: PlatformFilter) => {
    if (platform === 'all') {
      setSelectedPlatforms(['all']);
    } else {
      const newSelection = selectedPlatforms.filter(p => p !== 'all');
      if (newSelection.includes(platform)) {
        const filtered = newSelection.filter(p => p !== platform);
        setSelectedPlatforms(filtered.length === 0 ? ['all'] : filtered);
      } else {
        setSelectedPlatforms([...newSelection, platform]);
      }
    }
  };

  const toggleGenre = (genreId: string) => {
    if (selectedGenres.includes(genreId)) {
      setSelectedGenres(selectedGenres.filter(g => g !== genreId));
    } else {
      setSelectedGenres([...selectedGenres, genreId]);
    }
  };

  // Sauvegarder les paramètres
  const handleSaveSettings = () => {
    const socket = socketService.getSocket();
    const filters: RoomFilters = {
      platforms: selectedPlatforms,
      genres: selectedGenres.length > 0 ? selectedGenres : undefined,
      price: selectedPrice,
    };

    socket.emit('update-room-settings', { roomId, filters, matchThreshold }, (response: any) => {
      if (response.success) {
        setShowSettingsModal(false);
        Alert.alert('Succès', 'Paramètres mis à jour avec succès !');
      } else {
        Alert.alert('Erreur', response.error || 'Impossible de mettre à jour les paramètres');
      }
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Lobby</Text>
            <Text style={styles.subtitle}>En attente des joueurs...</Text>
          </View>
          {isCreator && (
            <TouchableOpacity style={styles.settingsButton} onPress={handleOpenSettings}>
              <Text style={styles.settingsButtonText}>⚙️</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.codeContainer}>
        <Text style={styles.codeLabel}>Code de la room</Text>
        <Text style={styles.code}>{roomId}</Text>
        <View style={styles.codeActions}>
          <TouchableOpacity style={styles.codeButton} onPress={handleCopyCode}>
            <Text style={styles.codeButtonText}>Copier</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.codeButton} onPress={handleShare}>
            <Text style={styles.codeButtonText}>Partager</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.participantsSection}>
        <Text style={styles.sectionTitle}>
          Participants ({room.participants.length})
        </Text>
        <ScrollView style={styles.participantsList}>
          {room.participants.map((participant) => (
            <View key={participant.id} style={styles.participantCard}>
              <View style={styles.participantAvatar}>
                <Text style={styles.participantInitial}>
                  {participant.username.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.participantInfo}>
                <Text style={styles.participantName}>{participant.username}</Text>
                {participant.isCreator && (
                  <Text style={styles.creatorBadge}>👑 Leader</Text>
                )}
              </View>
              {isCreator && !participant.isCreator && (
                <TouchableOpacity
                  style={styles.transferButton}
                  onPress={() => handleTransferLeadership(participant.id, participant.username)}
                >
                  <Text style={styles.transferButtonText}>👑</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.footer}>
        {isCreator ? (
          <TouchableOpacity
            style={[styles.startButton, room.participants.length < 2 && styles.startButtonDisabled]}
            onPress={handleStartSession}
            disabled={room.participants.length < 2}
          >
            <Text style={styles.startButtonText}>
              {room.participants.length < 2 ? 'En attente de joueurs...' : 'Lancer la session'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.waitingContainer}>
            <Text style={styles.waitingText}>
              En attente que le créateur lance la session...
            </Text>
          </View>
        )}

        <TouchableOpacity style={styles.leaveButton} onPress={handleLeaveRoom}>
          <Text style={styles.leaveButtonText}>Quitter la room</Text>
        </TouchableOpacity>
      </View>

      {/* Modal Settings */}
      <Modal
        visible={showSettingsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Paramètres de la room</Text>
              <TouchableOpacity onPress={() => setShowSettingsModal(false)}>
                <Text style={styles.modalCloseButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Plateformes */}
              <View style={styles.section}>
                <Text style={styles.modalSectionTitle}>Plateformes</Text>
                <View style={styles.optionsGrid}>
                  {PLATFORMS.map((platform) => (
                    <TouchableOpacity
                      key={platform.value}
                      style={[
                        styles.optionButton,
                        selectedPlatforms.includes(platform.value) && styles.optionButtonActive
                      ]}
                      onPress={() => togglePlatform(platform.value)}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selectedPlatforms.includes(platform.value) && styles.optionTextActive
                        ]}
                      >
                        {platform.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Genres */}
              <View style={styles.section}>
                <Text style={styles.modalSectionTitle}>Genres</Text>
                <Text style={styles.sectionDescription}>Sélectionne un ou plusieurs genres (optionnel)</Text>
                <View style={styles.optionsGrid}>
                  {GENRES.map((genre) => (
                    <TouchableOpacity
                      key={genre.value}
                      style={[
                        styles.optionButton,
                        selectedGenres.includes(genre.value) && styles.optionButtonActive
                      ]}
                      onPress={() => toggleGenre(genre.value)}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selectedGenres.includes(genre.value) && styles.optionTextActive
                        ]}
                      >
                        {genre.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Prix */}
              <View style={styles.section}>
                <Text style={styles.modalSectionTitle}>Prix</Text>
                <View style={styles.optionsGrid}>
                  {PRICES.map((price) => (
                    <TouchableOpacity
                      key={price.value}
                      style={[
                        styles.optionButton,
                        selectedPrice === price.value && styles.optionButtonActive
                      ]}
                      onPress={() => setSelectedPrice(price.value)}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selectedPrice === price.value && styles.optionTextActive
                        ]}
                      >
                        {price.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Match Threshold */}
              <View style={styles.section}>
                <Text style={styles.modalSectionTitle}>Pourcentage de votes requis</Text>
                <Text style={styles.sectionDescription}>
                  Nombre minimum de joueurs qui doivent aimer un jeu pour qu&apos;il soit considéré comme un match
                </Text>
                <View style={styles.optionsGrid}>
                  {MATCH_THRESHOLDS.map((threshold) => (
                    <TouchableOpacity
                      key={threshold}
                      style={[
                        styles.optionButton,
                        matchThreshold === threshold && styles.optionButtonActive
                      ]}
                      onPress={() => setMatchThreshold(threshold)}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          matchThreshold === threshold && styles.optionTextActive
                        ]}
                      >
                        {threshold}%
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.thresholdInfo}>
                  Avec {matchThreshold}% requis, il faut au moins {matchThreshold === 100 ? 'tous les' : `${Math.ceil(matchThreshold / 100 * 10)} sur 10`} joueurs pour un match
                </Text>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.saveButton} onPress={handleSaveSettings}>
                <Text style={styles.saveButtonText}>Enregistrer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 24,
    paddingTop: 60,
  },
  header: {
    marginBottom: 32,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerText: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#94a3b8',
  },
  settingsButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#1e293b',
  },
  settingsButtonText: {
    fontSize: 24,
  },
  codeContainer: {
    backgroundColor: '#1e293b',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 32,
  },
  codeLabel: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 8,
  },
  code: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#6366f1',
    letterSpacing: 4,
    marginBottom: 16,
  },
  codeActions: {
    flexDirection: 'row',
    gap: 12,
  },
  codeButton: {
    backgroundColor: '#334155',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  codeButtonText: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '600',
  },
  participantsSection: {
    flex: 1,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#e2e8f0',
    marginBottom: 16,
  },
  participantsList: {
    flex: 1,
  },
  participantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  participantAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  participantInitial: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  participantInfo: {
    flex: 1,
  },
  participantName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e2e8f0',
  },
  creatorBadge: {
    fontSize: 12,
    color: '#fbbf24',
    marginTop: 4,
    fontWeight: '600',
  },
  transferButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#334155',
  },
  transferButtonText: {
    fontSize: 20,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  modalCloseButton: {
    fontSize: 24,
    color: '#94a3b8',
    padding: 4,
  },
  modalBody: {
    padding: 20,
  },
  section: {
    marginBottom: 32,
  },
  modalSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 16,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  optionButtonActive: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  optionText: {
    fontSize: 14,
    color: '#94a3b8',
    fontWeight: '500',
  },
  optionTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  thresholdInfo: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 12,
    fontStyle: 'italic',
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  saveButton: {
    backgroundColor: '#6366f1',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  footer: {
    gap: 12,
  },
  startButton: {
    backgroundColor: '#6366f1',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  startButtonDisabled: {
    opacity: 0.5,
  },
  startButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  waitingContainer: {
    padding: 18,
    alignItems: 'center',
  },
  waitingText: {
    color: '#94a3b8',
    fontSize: 16,
    textAlign: 'center',
  },
  leaveButton: {
    padding: 18,
    alignItems: 'center',
  },
  leaveButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 18,
    textAlign: 'center',
  },
});
