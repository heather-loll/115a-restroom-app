import BottomSheet, {
  BottomSheetHandle,
  BottomSheetHandleProps,
  BottomSheetView,
} from '@gorhom/bottom-sheet';
import { X } from 'lucide-react-native';
import { Dispatch, SetStateAction, useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AmenityToggleList from './AmenityToggleList';

export default function FilterSheet({
  applied,
  setApplied,
  setFilterSheetOpen,
}: {
  applied: amenityFilters;
  setApplied: Dispatch<SetStateAction<amenityFilters>>;
  setFilterSheetOpen: Dispatch<SetStateAction<boolean>>;
}) {
  const [draft, setDraft] = useState<amenityFilters>(applied);

  const close = () => {
    bottomSheetRef.current?.close();
  };

  const renderHandle = useCallback(
    (BottomSheetHandleProp: BottomSheetHandleProps) => (
      <View>
        <BottomSheetHandle {...BottomSheetHandleProp} />
        <Pressable style={styles.closeButton} onPress={() => close()}>
          <X size={24} color="#85858B" />
        </Pressable>
      </View>
    ),
    [setFilterSheetOpen],
  );

  const bottomSheetRef = useRef<BottomSheet>(null);

  return (
    <BottomSheet
      ref={bottomSheetRef}
      enableDynamicSizing={false}
      snapPoints={[340]}
      enablePanDownToClose={true}
      handleComponent={renderHandle}
      index={0}
      onClose={() => {
        setApplied({ ...draft });
        setFilterSheetOpen(false);
      }}>
      <BottomSheetView style={styles.sheetContainer}>
        <Text style={styles.sheetHeader}>Filters</Text>
        <AmenityToggleList toggled={[draft, setDraft]} />
      </BottomSheetView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetContainer: {
    flex: 1,
    paddingInline: 24,
    paddingBottom: 36,
  },
  sheetHeader: {
    fontWeight: 800,
    fontSize: 24,
    marginBottom: 18,
  },
  listItemChecked: {
    borderColor: '#009966',
    backgroundColor: '#00996639',
  },
  listItem: {
    borderWidth: 2,
    borderRadius: 12,
    paddingBlock: 16,
    borderColor: '#dddddd',
    width: '48%',
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  amenityText: {
    fontSize: 13,
    fontWeight: 500,
  },
  closeButton: {
    position: 'absolute',
    right: 12,
    top: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
