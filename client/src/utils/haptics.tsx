import * as Haptics from 'expo-haptics';
import { useMMKVBoolean } from './cache';

export const haptic = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
};

export const hapticSelection = () => {
  Haptics.selectionAsync();
};
