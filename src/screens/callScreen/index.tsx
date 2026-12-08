import { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../components/common/Button';
import Brand from '../../components/presentation/Brand';
import WondrIcon from '../../components/presentation/WondrIcon';
import { colors } from '../../constants/Colors';
import useScreenStyles from '../../hooks/useScreenStyles';
import { globalStyles } from '../../styles/GlobalStyle';
import { createStyles } from './styles';

interface CallScreenProps {
  onEndCall: () => void;
}

export default function CallScreen({ onEndCall }: CallScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [startedAt] = useState(Date.now);
  const [elapsed, setElapsed] = useState(0);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
      Animated.timing(pulse, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  useEffect(() => {
    const updateElapsed = () => setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    const interval = setInterval(updateElapsed, 1000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') updateElapsed();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [startedAt]);

  const duration = [Math.floor(elapsed / 60), elapsed % 60].map(value => String(value).padStart(2, '0')).join(':');

  return (
    <View style={[globalStyles.screen, styles.screen]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 28 * unit, paddingBottom: insets.bottom + 24 * unit }]}>
        <Brand width={115 * unit} />
        <View style={styles.identity}>
          <View style={styles.rings}>
            <Animated.View pointerEvents="none" style={[styles.outerRing, {
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0.2] }),
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.16] }) }],
            }]} />
            <Animated.View pointerEvents="none" style={[styles.innerRing, {
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }],
            }]} />
            <View style={styles.avatar}><WondrIcon name="headset" size={64 * unit} /></View>
          </View>
          <Text style={styles.title}>Customer Service BNI</Text>
          <Text style={styles.subtitle}>Telepon bebas pulsa</Text>
          <View style={styles.durationPill}>
            <View style={styles.dot} />
            <Text style={styles.duration}>{duration}</Text>
          </View>
        </View>
        <View style={styles.controls}>
          <View style={styles.toggleRow}>
            <View style={styles.control}>
              <Pressable accessibilityRole="button" accessibilityLabel="Speaker" accessibilityState={{ selected: speaker }} onPress={() => setSpeaker(value => !value)} style={({ pressed }) => [styles.controlButton, speaker && styles.activeButton, pressed && styles.pressed]}>
                <WondrIcon name={speaker ? 'volume-high' : 'volume-medium'} size={28 * unit} />
              </Pressable>
              <Text style={styles.controlLabel}>Speaker {speaker ? 'aktif' : 'nonaktif'}</Text>
            </View>
            <View style={styles.control}>
              <Pressable accessibilityRole="button" accessibilityLabel="Mute" accessibilityState={{ selected: muted }} onPress={() => setMuted(value => !value)} style={({ pressed }) => [styles.controlButton, muted && styles.activeButton, pressed && styles.pressed]}>
                <WondrIcon name={muted ? 'microphone-off' : 'microphone-outline'} size={28 * unit} />
              </Pressable>
              <Text style={styles.controlLabel}>{muted ? 'Aktifkan mikrofon' : 'Nonaktifkan mikrofon'}</Text>
            </View>
          </View>
          <Button label="Tutup panggilan" onPress={onEndCall} style={styles.endButton}>
            <WondrIcon name="phone-hangup" size={32 * unit} color={colors.white} />
          </Button>
          <Text style={styles.endLabel}>Tutup panggilan</Text>
        </View>
      </ScrollView>
    </View>
  );
}
