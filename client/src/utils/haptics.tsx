import * as Haptics from 'expo-haptics';
import { useMMKVBoolean } from './cache';

export const haptic = () => {
  const [hapticsEnabled] = useMMKVBoolean('settings.hapticsEnabled');
  if (hapticsEnabled === false) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
};

export const hapticSelection = () => {
  const [hapticsEnabled] = useMMKVBoolean('settings.hapticsEnabled');
  if (hapticsEnabled === false) return;
  Haptics.selectionAsync();
};
