import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GAME_RULES } from '../constants/gameRules';
import {
  createFreshBoardState,
  enrichPlayer,
  getGameResult,
  rollAllDice,
} from '../utils/gameLogic';
import DiceFace from './DiceFace';
import ResultsModal from './ResultsModal';

const genderLabel = (gender) => {
  if (gender === 'male') return 'Homme';
  if (gender === 'female') return 'Femme';
  return 'Neutre';
};

export default function GameBoard({ initialPlayers, savedState, onPersist, onBackToSetup }) {
  const resolvedInitial = useMemo(() => {
    if (savedState && Array.isArray(savedState.players) && savedState.players.length === initialPlayers.length) {
      return {
        players: savedState.players.map(enrichPlayer),
        totalByPlayer: savedState.totalByPlayer || {},
        showResults: Boolean(savedState.showResults),
        round: Number(savedState.round || 1),
        roundRule: savedState.roundRule || null,
      };
    }
    return createFreshBoardState(initialPlayers);
  }, [initialPlayers, savedState]);

  const [players, setPlayers] = useState(resolvedInitial.players);
  const [totalByPlayer, setTotalByPlayer] = useState(resolvedInitial.totalByPlayer);
  const [showResults, setShowResults] = useState(resolvedInitial.showResults);
  const [round, setRound] = useState(resolvedInitial.round);
  const [roundRule, setRoundRule] = useState(resolvedInitial.roundRule);
  const [isRolling, setIsRolling] = useState(false);
  const [rulesVisible, setRulesVisible] = useState(resolvedInitial.round <= 1 && !resolvedInitial.showResults);

  useEffect(() => {
    onPersist({ players, totalByPlayer, showResults, round, roundRule });
  }, [players, totalByPlayer, showResults, round, roundRule, onPersist]);

  const activePlayers = players.filter((player) => !player.hasAbandoned);
  const isGameFinished = activePlayers.length <= 2;
  const winnersLabel = activePlayers.map((player) => player.name).join(' et ');

  const handleRoll = () => {
    if (activePlayers.length === 0 || isRolling || isGameFinished) {
      return;
    }

    setIsRolling(true);
    setShowResults(false);

    setTimeout(() => {
      const { players: rolledPlayers, rule } = rollAllDice(activePlayers);
      const rolledMap = new Map(rolledPlayers.map((player) => [player.id, player]));

      const mergedPlayers = players.map((player) => {
        if (player.hasAbandoned) {
          return {
            ...player,
            nbGorgeesABoire: 0,
            nbGorgeesADistrib: 0,
            aFaitUn: false,
            sixGivenBy: [],
          };
        }

        const rolledPlayer = rolledMap.get(player.id);
        if (!rolledPlayer) {
          return player;
        }

        return {
          ...rolledPlayer,
          sixGivenBy: [],
        };
      });

      setPlayers(mergedPlayers);
      setRoundRule(rule);
      setTotalByPlayer((previous) => {
        const updated = { ...previous };
        rolledPlayers.forEach((player) => {
          updated[player.id] = (updated[player.id] || 0) + (player.nbGorgeesABoire || 0);
        });
        return updated;
      });
      setRound((current) => current + 1);
      setShowResults(true);
      setIsRolling(false);
    }, 1300);
  };

  const handleAbandon = (playerId) => {
    setPlayers((currentPlayers) =>
      currentPlayers.map((player) => {
        if (player.id !== playerId || player.hasAbandoned) {
          return player;
        }
        return {
          ...player,
          hasAbandoned: true,
          nbGorgeesABoire: 0,
          nbGorgeesADistrib: 0,
          aFaitUn: false,
          sixGivenBy: [],
        };
      })
    );
  };

  const applySixDistribution = (distributionMap) => {
    if (!distributionMap || typeof distributionMap !== 'object') {
      return;
    }

    const bonusByTarget = {};
    const giverByTarget = {};

    players.forEach((player) => {
      if (player.hasAbandoned) {
        return;
      }

      const distrib = Number(player.nbGorgeesADistrib || 0);
      if (distrib <= 0) {
        return;
      }

      const targetId = distributionMap[player.id];
      if (!targetId) {
        return;
      }

      bonusByTarget[targetId] = (bonusByTarget[targetId] || 0) + distrib;
      giverByTarget[targetId] = [...(giverByTarget[targetId] || []), player.name];
    });

    if (Object.keys(bonusByTarget).length === 0) {
      return;
    }

    setPlayers((currentPlayers) =>
      currentPlayers.map((player) => {
        const bonus = bonusByTarget[player.id] || 0;
        if (!bonus) {
          return player;
        }

        return {
          ...player,
          nbGorgeesABoire: (player.nbGorgeesABoire || 0) + bonus,
          sixGivenBy: [...(player.sixGivenBy || []), ...(giverByTarget[player.id] || [])],
        };
      })
    );

    setTotalByPlayer((previous) => {
      const updated = { ...previous };
      Object.entries(bonusByTarget).forEach(([targetId, bonus]) => {
        updated[targetId] = (updated[targetId] || 0) + bonus;
      });
      return updated;
    });
  };

  const handleNewGame = () => {
    Alert.alert('Retour configuration', 'Revenir au setup avec les joueurs actuels ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Continuer', style: 'destructive', onPress: () => onBackToSetup(players) },
    ]);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Delzebuth - Manche {round}</Text>
        <Text style={styles.subtitle}>{activePlayers.length} joueur(s) actif(s)</Text>

        {isGameFinished ? (
          <View style={styles.winnerBanner}>
            <Text style={styles.winnerTitle}>Partie terminée</Text>
            <Text style={styles.winnerText}>
              {activePlayers.length === 2
                ? `Vainqueurs : ${winnersLabel}.`
                : activePlayers.length === 1
                ? `Vainqueur : ${winnersLabel}.`
                : 'Aucun joueur actif restant.'}
            </Text>
            <Text style={styles.winnerHint}>Il n'est plus possible de relancer.</Text>
          </View>
        ) : null}

        <View style={styles.actionRow}>
          <Pressable style={styles.secondaryBtn} onPress={() => setRulesVisible(true)}>
            <Text style={styles.secondaryBtnText}>Règles</Text>
          </Pressable>
          <Pressable style={styles.warningBtn} onPress={handleNewGame}>
            <Text style={styles.warningBtnText}>Nouvelle partie</Text>
          </Pressable>
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Lancers des dés</Text>
          <View style={styles.diceGrid}>
            {activePlayers.map((player) => (
              <DiceFace
                key={player.id}
                value={player.diceValue}
                color={player.diceColor}
                label={player.name}
                isRolling={isRolling}
              />
            ))}
          </View>

          <Pressable
            style={[styles.mainButton, (isRolling || activePlayers.length === 0 || isGameFinished) && styles.buttonDisabled]}
            onPress={handleRoll}
          >
            <Text style={styles.mainButtonText}>
              {isGameFinished ? 'Partie terminée' : isRolling ? 'Lancer en cours...' : 'Top à la vachette'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Classement total gorgées</Text>
          {players
            .slice()
            .sort((a, b) => (totalByPlayer[b.id] || 0) - (totalByPlayer[a.id] || 0))
            .map((player) => (
              <View key={`total-${player.id}`} style={styles.totalRow}>
                <View style={styles.totalIdentity}>
                  <Text style={[styles.totalName, player.hasAbandoned && styles.abandonedName]}>{player.name}</Text>
                  <Text style={styles.totalMeta}>{genderLabel(player.gender)}</Text>
                </View>
                <Text style={styles.totalValue}>{totalByPlayer[player.id] || 0}</Text>
                <Pressable
                  style={[styles.smallButton, (player.hasAbandoned || isRolling || isGameFinished) && styles.buttonDisabled]}
                  onPress={() => handleAbandon(player.id)}
                >
                  <Text style={styles.smallButtonText}>
                    {player.gender === 'male' ? 'Poser ses couilles' : 'Impressionner'}
                  </Text>
                </Pressable>
              </View>
            ))}
        </View>
      </ScrollView>

      <ResultsModal
        visible={showResults}
        players={activePlayers}
        roundRule={roundRule}
        ruleMessage={getGameResult(activePlayers, roundRule)}
        onApplySixDistribution={applySixDistribution}
        onClose={() => setShowResults(false)}
      />

      <Modal visible={rulesVisible} transparent animationType="fade" onRequestClose={() => setRulesVisible(false)}>
        <View style={styles.rulesOverlay}>
          <View style={styles.rulesCard}>
            <Text style={styles.rulesTitle}>Règles Delzebuth</Text>
            <ScrollView style={{ maxHeight: 420 }}>
              {GAME_RULES.map((rule, index) => (
                <Text key={`rule-${index}`} style={styles.ruleLine}>{index + 1}. {rule}</Text>
              ))}
            </ScrollView>
            <Pressable style={styles.mainButton} onPress={() => setRulesVisible(false)}>
              <Text style={styles.mainButtonText}>J'ai compris</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000000',
  },
  container: {
    padding: 16,
    gap: 12,
    paddingBottom: 42,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#F2F2F2',
  },
  subtitle: {
    color: 'rgba(242, 242, 242, 0.72)',
    fontSize: 14,
  },
  winnerBanner: {
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 59, 0.5)',
    borderRadius: 16,
    padding: 12,
    backgroundColor: 'rgba(138, 0, 0, 0.28)',
    gap: 6,
  },
  winnerTitle: {
    color: '#F2F2F2',
    fontSize: 18,
    fontWeight: '900',
  },
  winnerText: {
    color: '#F2F2F2',
    fontSize: 14,
    fontWeight: '700',
  },
  winnerHint: {
    color: 'rgba(242, 242, 242, 0.78)',
    fontSize: 13,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.18)',
    alignItems: 'center',
    paddingVertical: 10,
  },
  secondaryBtnText: {
    color: '#FFF',
    fontWeight: '800',
  },
  warningBtn: {
    flex: 1,
    backgroundColor: 'rgba(138, 0, 0, 0.42)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 59, 0.35)',
    alignItems: 'center',
    paddingVertical: 10,
  },
  warningBtnText: {
    color: '#FFF',
    fontWeight: '800',
  },
  panel: {
    backgroundColor: 'rgba(28, 28, 28, 0.84)',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.16)',
    padding: 14,
    gap: 12,
  },
  panelTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F2F2F2',
  },
  diceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  mainButton: {
    backgroundColor: '#8A0000',
    borderRadius: 999,
    alignItems: 'center',
    paddingVertical: 12,
  },
  mainButtonText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 16,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  totalRow: {
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.14)',
    borderRadius: 16,
    padding: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    gap: 8,
  },
  totalIdentity: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#F2F2F2',
  },
  abandonedName: {
    textDecorationLine: 'line-through',
    color: '#7E6A57',
  },
  totalMeta: {
    color: 'rgba(242, 242, 242, 0.72)',
    fontSize: 13,
  },
  totalValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FF3B3B',
  },
  smallButton: {
    backgroundColor: 'rgba(255, 59, 59, 0.16)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 59, 0.4)',
    alignItems: 'center',
    paddingVertical: 8,
  },
  smallButtonText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 13,
  },
  rulesOverlay: {
    flex: 1,
    backgroundColor: 'rgba(33, 24, 17, 0.6)',
    justifyContent: 'center',
    padding: 14,
  },
  rulesCard: {
    backgroundColor: 'rgba(28, 28, 28, 0.96)',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 59, 0.38)',
    padding: 14,
    gap: 10,
  },
  rulesTitle: {
    fontSize: 22,
    color: '#F2F2F2',
    fontWeight: '900',
  },
  ruleLine: {
    color: 'rgba(242, 242, 242, 0.72)',
    marginBottom: 8,
    fontSize: 14,
    lineHeight: 20,
  },
});
