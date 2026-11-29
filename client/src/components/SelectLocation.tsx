import { Dispatch, SetStateAction } from 'react';
import { useState, useEffect } from 'react';
import { StyleSheet, View, Pressable, Text } from 'react-native';
import { Crosshair, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getNearestAddress } from '../utils/location';

import { useSelectingLocationToCreateStore, useCurrentMapLocationStore } from '../utils/stores';
import { ProgressiveBlur } from './ProgressiveBlur';
import Button from './Button';

interface SelectLocationProps {
  setAddRestroomSheetOpen: Dispatch<SetStateAction<boolean>>;
}

export default function SelectLocation({ setAddRestroomSheetOpen }: SelectLocationProps) {
  const insets = useSafeAreaInsets();
  const [selectingLocation, setSelectingLocation] = useSelectingLocationToCreateStore();
  const [currentMapLocation] = useCurrentMapLocationStore();

  const [currentDisplayedAddress, setCurrentDisplayedAddress] = useState<string | null>(null);
  const [closeButtonVisible, setCloseButtonVisible] = useState(true);

  useEffect(() => {
    (async () => {
      const handler = setTimeout(async () => {
        const addressString = await getNearestAddress(
          currentMapLocation.longitude,
          currentMapLocation.latitude,
        );

        setCurrentDisplayedAddress(addressString);
      }, 1000);

      return () => {
        setCurrentDisplayedAddress(null);
        clearTimeout(handler);
      };
    })();
  }, [currentMapLocation]);

  const next = () => {
    setCloseButtonVisible(false);
    setAddRestroomSheetOpen(true);

    // Delay to prevent layout shift when adding back bottom nav
    setTimeout(() => {
      setSelectingLocation(false);
    }, 300);
  };
  const close = () => {
    setSelectingLocation(false);
  };

  return (
    <>
      <ProgressiveBlur style={styles.blur} />
      <View style={[styles.topAddressContainer, { paddingTop: insets.top }]}>
        <Text style={styles.topAddressText}>{currentDisplayedAddress ?? ''}</Text>
        <Text style={styles.topCoordsText}>
          ({currentMapLocation.latitude.toFixed(4)}, {currentMapLocation.longitude.toFixed(4)})
        </Text>
      </View>
      <View style={styles.crosshairsContainer}>
        <Crosshair size={28} color="white" />
      </View>
      <View style={styles.confirmLocationButtonContainer}>
        <Pressable
          style={[styles.cancelButton]}
          android_ripple={{ color: '#ffffff33', foreground: true }}
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          onPress={close}
          aria-label="cancel new restroom">
          <X color="#fff" size={24} />
        </Pressable>
        <Pressable
          onPress={next}
          style={styles.confirmLocationButton}
          android_ripple={{ color: '#0a0a0a33', foreground: true }}>
          <Text style={styles.confirmLocationText}>Confirm Location</Text>
        </Pressable>
      </View>
      {closeButtonVisible && (
        <Pressable style={styles.closeButton} onPress={() => close()}>
          <X size={24} color="#85858B" />
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  confirmLocationButtonContainer: {
    position: 'absolute',
    insetInline: 39,
    insetBlockEnd: 30,
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    elevation: 8, // Shadows for Android
    shadowColor: '#000', // Shadows for iOS
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    height: 52,
    width: 52,
    backgroundColor: 'gray',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 999,
  },
  confirmLocationButton: {
    flex: 1,
    backgroundColor: '#009966',
    borderRadius: 999,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    overflow: 'hidden',
    elevation: 8, // Shadows for Android
    shadowColor: '#000', // Shadows for iOS
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
  },
  confirmLocationText: {
    textAlign: 'start',
    fontWeight: 600,
    fontSize: 16,
    color: 'white',
  },
  nextArrow: {
    right: 8,
    color: 'white',
  },
  crosshairsContainer: {
    position: 'absolute',
    inset: 0,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
    mixBlendMode: 'difference',
  },
  topAddressContainer: {
    position: 'absolute',
    width: '100%',
    insetInline: 0,
    alignItems: 'center',
    pointerEvents: 'none',
    paddingBlock: 12,
    top: 0,
  },
  topAddressText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 600,
    textShadowColor: 'rgba(0, 0, 0, 1)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  topCoordsText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 400,
    textShadowColor: 'rgba(0, 0, 0, 1)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  blur: {
    width: '100%',
    height: 180,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: undefined,
  },
  closeButton: {
    position: 'absolute',
    right: 12,
    top: 64,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
    //ios and android layering, didn't fix my issue but it adds a neat shadow
    zIndex: 2,
    elevation: 2,
  },
});
