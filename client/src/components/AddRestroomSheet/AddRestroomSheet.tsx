import {
  useRef,
  useEffect,
  useState,
  Dispatch,
  SetStateAction,
  useCallback,
  ComponentRef,
} from 'react';
import { StyleSheet, View, Text, TextInput, Pressable } from 'react-native';
import BottomSheet, {
  BottomSheetHandle,
  BottomSheetHandleProps,
  BottomSheetScrollView,
} from '@gorhom/bottom-sheet';
import { haptic, hapticDecline } from '../../utils/haptics';
import { Pencil, X } from 'lucide-react-native';
import { errorToast } from '@/utils/toast';

import { useCurrentMapLocationStore } from '../../utils/stores';
import { getNearestAddress } from '../../utils/location';
import { API_submitRestroom } from '@/utils/api';

import CleanlinessRanking from './CleanlinessRanking';
import ToggleCardList from './ToggleCardList';

import Button from '../Button';

interface AddRestroomSheetProps {
  setAddRestroomSheetOpen: Dispatch<SetStateAction<boolean>>;
}
export default function AddRestroomSheet({ setAddRestroomSheetOpen }: AddRestroomSheetProps) {
  const filterSheetRef = useRef<BottomSheet>(null);
  const nameInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [currentMapLocation] = useCurrentMapLocationStore();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [cleanliness, setCleanliness] = useState<0 | 1 | 2 | 3>(0);
  const [amenities, setAmenities] = useState({
    paymentRequired: false,
    accessible: false,
    unisex: false,
    singleOccupancy: false,
    menstrualProductsAvailable: false,
    babyChangingStation: false,
  });

  useEffect(() => {
    getNearestAddress(currentMapLocation.longitude, currentMapLocation.latitude).then(a => {
      setAddress(a ?? '');
    });
  }, []);

  const submit = async () => {
    if (name.length === 0) {
      errorToast('Restroom must have a name');
      hapticDecline();
      return;
    }

    haptic();

    await API_submitRestroom(
      name,
      currentMapLocation.longitude,
      currentMapLocation.latitude,
      address,
      cleanliness || undefined,
      amenities,
    );

    setAddRestroomSheetOpen(false);
  };

  const updateAmenities = (id: AmenityId, value: boolean) => {
    const newAmenities = { ...amenities };
    newAmenities[id] = value;
    setAmenities(newAmenities);
  };

  const close = () => {
    filterSheetRef.current?.close();
  };

  const renderHandle = useCallback(
    (BottomSheetHandleProp: BottomSheetHandleProps) => (
      <View>
        <BottomSheetHandle {...BottomSheetHandleProp} />
        <Pressable
          accessibilityLabel="close add restroom sheet"
          style={styles.closeButton}
          onPress={() => close()}>
          <X size={24} color="#85858B" />
        </Pressable>
      </View>
    ),
    [],
  );

  return (
    <BottomSheet
      ref={filterSheetRef}
      snapPoints={['93%']}
      enablePanDownToClose={true}
      handleComponent={renderHandle}
      index={1}
      onClose={() => {
        setAddRestroomSheetOpen(false);
      }}>
      <BottomSheetScrollView style={styles.sheetContainer}>
        {/*<TextInput placeholder="Restroom Name" placeholderTextColor="gray" enterKeyHint='done' />*/}
        <View style={styles.headingContainer}>
          <TextInput
            style={styles.heading}
            ref={nameInputRef}
            onChangeText={setName}
            placeholder="Restroom name"
            enterKeyHint="done"
            autoFocus={true}
          />
          <Pressable
            style={styles.editNameIcon}
            aria-label="edit restroom name"
            onPress={() => {
              nameInputRef.current?.focus();
            }}>
            <Pencil size={14} color="gray" />
          </Pressable>
        </View>
        <Text style={styles.address}>{address}</Text>

        <Text style={styles.subheading}>Rate Cleanliness</Text>
        <CleanlinessRanking state={[cleanliness, setCleanliness]} />

        <Text style={styles.subheading}>Select Amenities</Text>
        <ToggleCardList updateAmenities={updateAmenities} />

        <Button onPress={submit}>Submit</Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetContainer: {
    flex: 1,
    paddingInline: 24,
    height: '100%',
  },
  headingContainer: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heading: {
    color: 'black',
    fontWeight: 800,
    fontSize: 26,
    alignSelf: 'flex-start',
    minWidth: 80,
    maxWidth: '100%',
  },
  subheading: {
    fontSize: 20,
    fontWeight: 700,
    marginBottom: 8,
  },
  address: {
    color: 'gray',
    fontSize: 14,
    marginBottom: 24,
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
    //ios and android layering, didn't fix my issue but it adds a neat shadow
    zIndex: 2,
    elevation: 2,
  },
  editNameIcon: {
    padding: 8,
    marginLeft: -4,
  },
});
