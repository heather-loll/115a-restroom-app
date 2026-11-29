import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';
import { hapticsDisabled } from './cache';

export const haptic = () => {
  if (hapticsDisabled()) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
};

export const hapticSelection = () => {
  if (hapticsDisabled()) return;
  Haptics.selectionAsync();
};

export const hapticDecline = () => {
  if (hapticsDisabled()) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
};
