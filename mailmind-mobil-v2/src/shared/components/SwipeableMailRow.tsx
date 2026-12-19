// SwipeableMailRow — Inbox listesinde sola kaydırma aksiyonları.
//   - Kısa swipe: Arşivle (gri) + Sil (kırmızı) butonları açılır
//   - Uzun (tam) swipe: doğrudan TRASH'e taşır, ekran "sürükle ve bırak" hissi verir
//
// react-native-gesture-handler v2'nin legacy Swipeable'ını kullanır
// (Reanimated bağımlılığı gerekmesin diye). dragX Animated.Value'una
// listener bağlayarak overshoot threshold'ında otomatik silme yapar.

import { useRef } from 'react';
import { Animated, Text, View, StyleSheet } from 'react-native';
import { RectButton, Swipeable } from 'react-native-gesture-handler';
import { MailRow, type MailRowMessage } from './MailRow';
import { usePalette } from '../theme/ThemeProvider';

const ACTION_WIDTH = 84;   // tek butonun genişliği
const OVERSHOOT_TRIGGER = -(ACTION_WIDTH * 2 + 80); // bu kadar sola çekilirse "tam swipe" sayılır

export function SwipeableMailRow({
  msg, onPress, onArchive, onDelete,
}: {
  msg: MailRowMessage;
  onPress?: () => void;
  /** Kısa swipe → "Arşivle" butonuna basıldığında. */
  onArchive: () => void;
  /** Kısa swipe → "Sil" butonu VEYA tam swipe → otomatik silme. */
  onDelete: () => void;
}) {
  const p = usePalette();
  const ref = useRef<Swipeable>(null);
  const firedRef = useRef(false);

  const fireDelete = () => {
    if (firedRef.current) return;
    firedRef.current = true;
    ref.current?.close();
    // Animasyon bitsin, sonra parent state'ini güncelle
    setTimeout(onDelete, 150);
  };

  const fireArchive = () => {
    ref.current?.close();
    setTimeout(onArchive, 150);
  };

  const renderRightActions = (
    _progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>,
  ) => {
    // dragX (Animated interpolation) kullanıcı kaydırdıkça negatif değer alır.
    // OVERSHOOT_TRIGGER'ı geçerse direkt sil — buton beklemeden.
    // Listener her render'da yeniden bağlanmasın diye tag'liyoruz.
    const tagged = dragX as any;
    if (!tagged.__mmListenerSet && typeof tagged.addListener === 'function') {
      tagged.__mmListenerSet = true;
      tagged.addListener(({ value }: { value: number }) => {
        if (value < OVERSHOOT_TRIGGER) fireDelete();
      });
    }

    return (
      <View style={{ flexDirection: 'row' }}>
        <RectButton style={[styles.action, { backgroundColor: p.fgMute }]} onPress={fireArchive}>
          <Text style={styles.actionText}>Arşivle</Text>
        </RectButton>
        <RectButton style={[styles.action, { backgroundColor: p.danger }]} onPress={fireDelete}>
          <Text style={styles.actionText}>Sil</Text>
        </RectButton>
      </View>
    );
  };

  return (
    <Swipeable
      ref={ref}
      renderRightActions={renderRightActions}
      friction={1.6}
      rightThreshold={40}
      overshootRight
      overshootFriction={8}
    >
      <MailRow msg={msg} onPress={onPress} />
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  action: {
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
