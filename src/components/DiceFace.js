import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

const DOT_LAYOUT = {
  1: ['center'],
  2: ['topLeft', 'bottomRight'],
  3: ['topLeft', 'center', 'bottomRight'],
  4: ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'],
  5: ['topLeft', 'topRight', 'center', 'bottomLeft', 'bottomRight'],
  6: ['topLeft', 'topRight', 'middleLeft', 'middleRight', 'bottomLeft', 'bottomRight'],
};

export default function DiceFace({ value, color, size = 64, label, isRolling = false }) {
  const dots = DOT_LAYOUT[value] || [];
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isRolling) {
      spinValue.stopAnimation(() => {
        spinValue.setValue(0);
      });
      return undefined;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(spinValue, {
          toValue: 1,
          duration: 420,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(spinValue, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );

    loop.start();
    return () => {
      loop.stop();
      spinValue.setValue(0);
    };
  }, [isRolling, spinValue]);

  const animatedStyle = useMemo(() => {
    const rotate = spinValue.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg'],
    });
    const scale = spinValue.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [1, 1.06, 1],
    });

    return {
      transform: [{ rotate }, { scale }],
    };
  }, [spinValue]);

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Animated.View style={[styles.dice, { width: size, height: size }, animatedStyle]}>
        {dots.map((pos, index) => (
          <View key={`${pos}-${index}`} style={[styles.dot, styles[pos], { backgroundColor: color }]} />
        ))}
      </Animated.View>
      <Text style={[styles.value, { color }]}>{value || 0}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(242, 242, 242, 0.16)',
    borderRadius: 22,
    padding: 10,
    minWidth: 130,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F2F2F2',
    textAlign: 'center',
  },
  dice: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.22)',
    backgroundColor: '#F2F2F2',
    position: 'relative',
  },
  dot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    position: 'absolute',
  },
  value: {
    fontSize: 24,
    fontWeight: '800',
  },
  topLeft: { top: 10, left: 10 },
  topRight: { top: 10, right: 10 },
  middleLeft: { top: '50%', left: 10, marginTop: -5.5 },
  middleRight: { top: '50%', right: 10, marginTop: -5.5 },
  center: { top: '50%', left: '50%', marginTop: -5.5, marginLeft: -5.5 },
  bottomLeft: { bottom: 10, left: 10 },
  bottomRight: { bottom: 10, right: 10 },
});
