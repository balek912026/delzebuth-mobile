import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useMemo, useState, useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import GameBoard from './src/components/GameBoard';
import GameSetup from './src/components/GameSetup';
import { enrichPlayer } from './src/utils/gameLogic';

const APP_STORAGE_KEY = 'delzebuth-app-state-v1';
const GAME_PROGRESS_KEY = 'delzebuth-game-progress-v1';

const parseSavedState = (raw) => {
  if (!raw) {
    return { gameState: 'setup', setupPlayers: [] };
  }

  try {
    const parsed = JSON.parse(raw);
    const setupPlayers = Array.isArray(parsed.setupPlayers)
      ? parsed.setupPlayers.map(enrichPlayer)
      : [];

    const gameState = parsed.gameState === 'playing' && setupPlayers.length >= 3
      ? 'playing'
      : 'setup';

    return { gameState, setupPlayers };
  } catch (error) {
    return { gameState: 'setup', setupPlayers: [] };
  }
};

const parseBoardState = (raw) => {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.players)) {
      return null;
    }
    return parsed;
  } catch (error) {
    return null;
  }
};

export default function App() {
  const [isBooting, setIsBooting] = useState(true);
  const [gameState, setGameState] = useState('setup');
  const [setupPlayers, setSetupPlayers] = useState([]);
  const [players, setPlayers] = useState([]);
  const [savedBoardState, setSavedBoardState] = useState(null);

  useEffect(() => {
    const hydrate = async () => {
      const [rawAppState, rawBoardState] = await Promise.all([
        AsyncStorage.getItem(APP_STORAGE_KEY),
        AsyncStorage.getItem(GAME_PROGRESS_KEY),
      ]);

      const appState = parseSavedState(rawAppState);
      const boardState = parseBoardState(rawBoardState);

      setGameState(appState.gameState);
      setSetupPlayers(appState.setupPlayers);
      setPlayers(appState.setupPlayers);
      setSavedBoardState(boardState);
      setIsBooting(false);
    };

    hydrate();
  }, []);

  useEffect(() => {
    if (isBooting) {
      return;
    }

    AsyncStorage.setItem(
      APP_STORAGE_KEY,
      JSON.stringify({
        gameState,
        setupPlayers,
      })
    );
  }, [gameState, setupPlayers, isBooting]);

  const handleStartGame = useCallback((selectedPlayers) => {
    const normalizedPlayers = selectedPlayers.map(enrichPlayer);
    setSetupPlayers(normalizedPlayers);
    setPlayers(normalizedPlayers);
    setSavedBoardState(null);
    setGameState('playing');
  }, []);

  const handleBackToSetup = useCallback(async (playersFromGame = []) => {
    const normalizedPlayers = (playersFromGame || players).map(enrichPlayer);
    setSetupPlayers(normalizedPlayers);
    setPlayers(normalizedPlayers);
    setSavedBoardState(null);
    setGameState('setup');
    await AsyncStorage.removeItem(GAME_PROGRESS_KEY);
  }, [players]);

  const persistBoardState = useCallback(async (boardState) => {
    setSavedBoardState(boardState);
    await AsyncStorage.setItem(GAME_PROGRESS_KEY, JSON.stringify(boardState));
  }, []);

  const screen = useMemo(() => {
    if (gameState === 'setup') {
      return <GameSetup onStartGame={handleStartGame} initialPlayers={setupPlayers} />;
    }

    return (
      <GameBoard
        initialPlayers={players}
        savedState={savedBoardState}
        onPersist={persistBoardState}
        onBackToSetup={handleBackToSetup}
      />
    );
  }, [gameState, players, savedBoardState, setupPlayers]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          {isBooting ? <ActivityIndicator size="large" color="#E85D04" /> : screen}
        </View>
        <StatusBar style="dark" />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#000000',
  },
  container: {
    flex: 1,
  },
});
