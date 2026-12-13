/**
 * PrintMate AI — Splash Screen
 *
 * Just the image, full screen, perfectly fitted on every device/orientation.
 * No overlays, no spinner, no text — the artwork says it all.
 *
 * resizeMode="contain" ensures the full artwork is always visible.
 * The background colour (#0E1016) matches the image edges so letterbox
 * areas (on wide screens / landscape) are invisible.
 *
 * Animation: fade in → hold → fade out → onFinish()
 */

import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  Animated,
  Easing,
  StatusBar,
} from 'react-native';

const SPLASH_IMAGE = require('../../assets/images/splash.png');

export interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const screenOp = useRef(new Animated.Value(0)).current;
  const exitOp   = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      // fade in
      Animated.timing(screenOp, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      // hold
      Animated.delay(2200),
      // fade out
      Animated.timing(exitOp, {
        toValue: 1,
        duration: 500,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => onFinish());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View style={[styles.root, { opacity: screenOp }]}>
      <StatusBar hidden />

      <Animated.Image
        source={SPLASH_IMAGE}
        style={styles.image}
        resizeMode="contain"
      />

      {/* exit overlay */}
      <Animated.View
        pointerEvents="none"
        style={[styles.exit, { opacity: exitOp }]}
      />
    </Animated.View>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E1016',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  exit: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#0E1016',
  },
});
