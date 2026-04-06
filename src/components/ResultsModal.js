import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import DiceFace from './DiceFace';

const roundRuleBlocksDistribution = (rule) =>
  rule === 'tousLesMeme' || rule === 'tousLesMemeSaufUn' || rule === 'suiteParfaite';

export default function ResultsModal({
  visible,
  players,
  roundRule,
  ruleMessage,
  onApplySixDistribution,
  onClose,
}) {
  const [distributionTargets, setDistributionTargets] = useState({});
  const [distributionApplied, setDistributionApplied] = useState(false);
  const wasVisibleRef = useRef(false);

  const playersWhoDistribute = useMemo(
    () => players.filter((player) => (player.nbGorgeesADistrib || 0) > 0),
    [players]
  );

  const playersWhoDrink = useMemo(
    () => players.filter((player) => (player.nbGorgeesABoire || 0) > 0),
    [players]
  );

  const normalLosingValue = useMemo(() => {
    if (roundRule !== 'normal') {
      return null;
    }

    const values = players
      .map((player) => player.diceValue)
      .filter((value) => value > 1);

    if (values.length === 0) {
      return null;
    }

    return Math.min(...values);
  }, [players, roundRule]);

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      const defaults = {};
      playersWhoDistribute.forEach((player) => {
        defaults[player.id] = player.id;
      });
      setDistributionTargets(defaults);
      setDistributionApplied(false);
    }

    wasVisibleRef.current = visible;
  }, [visible, playersWhoDistribute]);

  const isBlocked = roundRuleBlocksDistribution(roundRule);
  const mustValidateDistribution = playersWhoDistribute.length > 0 && !isBlocked && !distributionApplied;

  const setTarget = (giverId, targetId) => {
    setDistributionTargets((current) => ({
      ...current,
      [giverId]: targetId,
    }));
  };

  const applyDistribution = () => {
    if (distributionApplied || isBlocked) {
      return;
    }
    onApplySixDistribution(distributionTargets);
    setDistributionApplied(true);
  };

  const getReason = (player) => {
    const reasons = [];

    if (player.specialAntoineMarine) {
      reasons.push('Règle spéciale : Antoine a fait 6, Marine boit 1 gorgée.');
    }

    if (roundRule === 'defaiteAlea' && player.diceValue === 0 && (player.nbGorgeesABoire || 0) === 5) {
      reasons.push('Défaite aléa : dé tombé de la table (5 gorgées).');
    }

    if (roundRule === 'tousLesMeme') {
      reasons.push(`Tous les mêmes : tout le monde boit ${player.diceValue} gorgée(s).`);
    }

    if (roundRule === 'tousLesMemeSaufUn') {
      reasons.push('Tous les mêmes sauf un : joueur différent pénalisé.');
    }

    if (roundRule === 'suiteParfaite') {
      reasons.push('Suite parfaite : 1 gorgée pour tout le monde.');
    }

    if (player.aFaitUn) {
      reasons.push(`A fait 1 puis relance sur ${player.diceValue}.`);
    }

    if (Array.isArray(player.oneTriggeredBy) && player.oneTriggeredBy.length > 0) {
      reasons.push(`Impacté par la relance de ${player.oneTriggeredBy.join(', ')}.`);
    }

    if (
      roundRule === 'normal' &&
      normalLosingValue !== null &&
      player.diceValue === normalLosingValue &&
      player.diceValue > 1
    ) {
      if (player.diceValue >= 4) {
        reasons.push(`Règle normale : plus petit dé > 1 (${normalLosingValue}), pénalité de 2 gorgées.`);
      } else {
        reasons.push(`Règle normale : plus petit dé > 1 (${normalLosingValue}), pénalité de 1 gorgée.`);
      }
    }

    if (Array.isArray(player.sixGivenBy) && player.sixGivenBy.length > 0) {
      reasons.push(`Reçoit des gorgées via un 6 de ${player.sixGivenBy.join(', ')}.`);
    }

    if (reasons.length > 0) {
      return reasons.map((reason) => `• ${reason}`).join('\n');
    }

    return '• Cause de pénalité appliquée sur la manche en cours.';
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Résultats de manche</Text>
          <Text style={styles.rule}>{ruleMessage}</Text>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            <Text style={styles.sectionTitle}>Des</Text>
            <View style={styles.diceRow}>
              {players.map((player) => (
                <View key={`dice-${player.id}`} style={styles.diceItem}>
                  <DiceFace value={player.initialDiceValue || player.diceValue || 0} color={player.diceColor} size={52} />
                  {player.aFaitUn && player.rerollDiceValue ? (
                    <DiceFace value={player.rerollDiceValue} color={player.diceColor} size={42} />
                  ) : null}
                  <Text style={styles.diceLabel}>{player.name}</Text>
                </View>
              ))}
            </View>

            {playersWhoDistribute.length > 0 ? (
              <View style={styles.block}>
                <Text style={styles.sectionTitle}>Distribution des 6</Text>
                {isBlocked ? (
                  <Text style={styles.muted}>Pas de distribution sur cette règle gagnante.</Text>
                ) : distributionApplied ? (
                  <Text style={styles.muted}>Distribution enregistrée.</Text>
                ) : (
                  playersWhoDistribute.map((giver) => {
                    const selectedTargetId = distributionTargets[giver.id];
                    return (
                      <View key={`giver-${giver.id}`} style={styles.targetGroup}>
                        <Text style={styles.targetTitle}>{giver.name} donne 2 gorgées à :</Text>
                        <View style={styles.targetList}>
                          {players.map((targetPlayer) => {
                            const isSelected = selectedTargetId === targetPlayer.id;
                            return (
                              <Pressable
                                key={`target-${giver.id}-${targetPlayer.id}`}
                                style={[styles.targetLine, isSelected && styles.targetLineSelected]}
                                onPress={() => setTarget(giver.id, targetPlayer.id)}
                              >
                                <Text style={[styles.targetLineText, isSelected && styles.targetLineTextSelected]}>
                                  {targetPlayer.name}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    );
                  })
                )}

                {!isBlocked && !distributionApplied ? (
                  <Pressable style={styles.applyButton} onPress={applyDistribution}>
                    <Text style={styles.applyButtonText}>Qui veut mon six ?</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            <Text style={styles.sectionTitle}>Qui boit</Text>
            {playersWhoDrink.length === 0 ? (
              <Text style={styles.muted}>Personne ne boit cette manche.</Text>
            ) : (
              playersWhoDrink
                .slice()
                .sort((a, b) => (b.nbGorgeesABoire || 0) - (a.nbGorgeesABoire || 0))
                .map((player) => (
                  <View key={`drink-${player.id}`} style={styles.drinkLine}>
                    <View style={styles.drinkTextWrap}>
                      <Text style={styles.playerName}>{player.name}</Text>
                      <Text style={styles.reason}>{getReason(player)}</Text>
                    </View>
                    <Text style={styles.drinkValue}>{player.nbGorgeesABoire || 0}</Text>
                  </View>
                ))
            )}
          </ScrollView>

          <Pressable
            style={[styles.closeButton, mustValidateDistribution && styles.closeButtonDisabled]}
            onPress={onClose}
            disabled={mustValidateDistribution}
          >
            <Text style={styles.closeButtonText}>Fermer</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    padding: 14,
  },
  card: {
    maxHeight: '90%',
    backgroundColor: 'rgba(28, 28, 28, 0.96)',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 59, 0.38)',
    padding: 14,
    gap: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#F2F2F2',
  },
  rule: {
    color: 'rgba(242, 242, 242, 0.72)',
    fontSize: 14,
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    gap: 10,
    paddingBottom: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#F2F2F2',
  },
  diceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  diceItem: {
    alignItems: 'center',
    gap: 6,
  },
  diceLabel: {
    fontSize: 12,
    color: 'rgba(242, 242, 242, 0.72)',
    fontWeight: '700',
  },
  block: {
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.14)',
    borderRadius: 16,
    padding: 10,
    gap: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  muted: {
    color: 'rgba(242, 242, 242, 0.72)',
  },
  targetLine: {
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.14)',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    alignSelf: 'flex-start',
  },
  targetLineSelected: {
    borderColor: 'rgba(255, 59, 59, 0.58)',
    backgroundColor: 'rgba(255, 59, 59, 0.22)',
  },
  targetLineText: {
    color: '#F2F2F2',
    fontWeight: '600',
  },
  targetLineTextSelected: {
    fontWeight: '800',
  },
  targetGroup: {
    gap: 7,
  },
  targetTitle: {
    color: 'rgba(242, 242, 242, 0.72)',
    fontSize: 13,
    fontWeight: '700',
  },
  targetList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  applyButton: {
    backgroundColor: '#8A0000',
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#FFF',
    fontWeight: '800',
  },
  drinkLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.14)',
    borderRadius: 16,
    padding: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  drinkTextWrap: {
    flex: 1,
    paddingRight: 8,
  },
  playerName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#F2F2F2',
  },
  reason: {
    color: 'rgba(242, 242, 242, 0.72)',
    fontSize: 12,
    lineHeight: 18,
  },
  drinkValue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FF3B3B',
  },
  closeButton: {
    backgroundColor: '#FF3B3B',
    borderRadius: 999,
    alignItems: 'center',
    paddingVertical: 12,
  },
  closeButtonDisabled: {
    opacity: 0.45,
  },
  closeButtonText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 16,
  },
});
