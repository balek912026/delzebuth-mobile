import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DICE_COLORS, enrichPlayer } from '../utils/gameLogic';

const genders = [
  { key: 'male', label: 'Homme', icon: 'M' },
  { key: 'female', label: 'Femme', icon: 'F' },
  { key: 'neutral', label: 'Neutre', icon: 'N' },
];

const genderLabel = (gender) => genders.find((g) => g.key === gender)?.label || 'Neutre';

export default function GameSetup({ initialPlayers = [], onStartGame }) {
  const [players, setPlayers] = useState(initialPlayers.map(enrichPlayer));
  const [name, setName] = useState('');
  const [gender, setGender] = useState('neutral');

  useEffect(() => {
    setPlayers(initialPlayers.map(enrichPlayer));
  }, [initialPlayers]);

  const addPlayer = () => {
    if (!name.trim()) {
      return;
    }
    if (players.length >= 6) {
      Alert.alert('Limite atteinte', 'Maximum 6 joueurs.');
      return;
    }

    const nextPlayer = {
      id: `player-${Date.now()}`,
      name: name.trim(),
      gender,
      diceColor: DICE_COLORS[players.length % DICE_COLORS.length],
      diceValue: 0,
      nbGorgeesABoire: 0,
      nbGorgeesADistrib: 0,
      aFaitUn: false,
    };

    setPlayers((current) => [...current, enrichPlayer(nextPlayer)]);
    setName('');
    setGender('neutral');
  };

  const removePlayer = (id) => {
    setPlayers((current) => current.filter((player) => player.id !== id));
  };

  const cycleColor = (id) => {
    setPlayers((current) =>
      current.map((player) => {
        if (player.id !== id) {
          return player;
        }
        const index = DICE_COLORS.indexOf(player.diceColor);
        const nextIndex = index >= 0 ? (index + 1) % DICE_COLORS.length : 0;
        return { ...player, diceColor: DICE_COLORS[nextIndex] };
      })
    );
  };

  const startGame = () => {
    if (players.length < 3) {
      Alert.alert('Pas assez de joueurs', 'Minimum 3 joueurs pour lancer une partie.');
      return;
    }
    onStartGame(players);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Delzebuth Mobile</Text>
      <Text style={styles.subtitle}>Configuration de la partie</Text>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Ajouter un joueur</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Nom du joueur"
          style={styles.input}
          placeholderTextColor="#8A7F75"
        />

        <View style={styles.genderRow}>
          {genders.map((entry) => (
            <Pressable
              key={entry.key}
              style={[styles.genderButton, gender === entry.key && styles.genderButtonActive]}
              onPress={() => setGender(entry.key)}
            >
              <Text style={styles.genderIcon}>{entry.icon}</Text>
              <Text style={styles.genderText}>{entry.label}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable style={[styles.button, !name.trim() && styles.buttonDisabled]} onPress={addPlayer}>
          <Text style={styles.buttonText}>Ajouter</Text>
        </Pressable>
      </View>

      <View style={styles.panel}>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>Joueurs inscrits</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{players.length}/6</Text>
          </View>
        </View>
        {players.length === 0 ? (
          <Text style={styles.emptyText}>Aucun joueur ajouté.</Text>
        ) : (
          players.map((player) => (
            <View key={player.id} style={styles.playerCard}>
              <View>
                <Text style={styles.playerName}>{player.name}</Text>
                <Text style={styles.playerMeta}>{genderLabel(player.gender)}</Text>
              </View>
              <View style={styles.playerActions}>
                <Pressable style={[styles.colorDot, { backgroundColor: player.diceColor }]} onPress={() => cycleColor(player.id)} />
                <Pressable style={styles.removeButton} onPress={() => removePlayer(player.id)}>
                  <Text style={styles.removeButtonText}>Retirer</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      <Pressable
        style={[styles.primaryButton, players.length < 3 && styles.buttonDisabled]}
        onPress={startGame}
      >
        <Text style={styles.primaryButtonText}>
          {players.length >= 3 ? 'Démarrer la partie' : 'En attente de joueurs'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 14,
    backgroundColor: '#000000',
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: '#F2F2F2',
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(242, 242, 242, 0.72)',
    marginBottom: 4,
  },
  panel: {
    backgroundColor: 'rgba(28, 28, 28, 0.84)',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.16)',
    padding: 14,
    gap: 12,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  panelTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F2F2F2',
  },
  countBadge: {
    minWidth: 54,
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 10,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 59, 59, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 59, 0.4)',
  },
  countBadgeText: {
    color: '#F2F2F2',
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.22)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#F2F2F2',
    backgroundColor: '#1C1C1C',
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderButton: {
    flex: 1,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.2)',
    borderRadius: 18,
    paddingVertical: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.34)',
  },
  genderButtonActive: {
    backgroundColor: 'rgba(255, 59, 59, 0.22)',
    borderColor: 'rgba(255, 59, 59, 0.58)',
  },
  genderIcon: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F2F2F2',
  },
  genderText: {
    fontSize: 12,
    color: '#F2F2F2',
  },
  button: {
    backgroundColor: '#8A0000',
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  emptyText: {
    color: 'rgba(242, 242, 242, 0.72)',
  },
  playerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.14)',
    borderRadius: 22,
    padding: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
  },
  playerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F2F2F2',
  },
  playerMeta: {
    fontSize: 13,
    color: 'rgba(242, 242, 242, 0.72)',
  },
  playerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  colorDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.55)',
  },
  removeButton: {
    backgroundColor: '#000000',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  removeButtonText: {
    color: '#FFF',
    fontWeight: '700',
  },
  primaryButton: {
    backgroundColor: '#FF3B3B',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 24,
  },
  primaryButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '900',
  },
});
