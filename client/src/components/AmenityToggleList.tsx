import { Dispatch } from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';

import {
  Accessibility,
  Baby,
  DoorClosed,
  Droplets,
  LockKeyhole,
  LucideIcon,
  Transgender,
} from 'lucide-react-native';
import { SetStateAction } from 'react';

function ToggleAmenity(props: {
  id: string;
  label: string;
  icon: LucideIcon;
  checked: boolean;
  onToggle: Function;
}) {
  return (
    <Pressable
      style={[styles.listItem, props.checked ? styles.listItemChecked : {}]}
      onPress={() => {
        props.onToggle(props.id);
      }}>
      <props.icon color="#000" size={22} />
      <Text style={styles.amenityText}>{props.label}</Text>
    </Pressable>
  );
}

export default function AmenityToggleList({
  toggled,
}: {
  toggled: [amenityFilters, Dispatch<SetStateAction<amenityFilters>>];
}) {
  const [toggleState, setToggleState] = toggled;
  const toggleAmenity = (id: string) => {
    setToggleState(prev => ({ ...prev, [id]: !(prev as Record<string, boolean>)[id] }));
  };

  return (
    <View style={styles.amenityContainer}>
      <ToggleAmenity
        id="paymentRequired"
        label="Customers Only"
        icon={LockKeyhole}
        checked={toggleState.paymentRequired}
        onToggle={toggleAmenity}
      />
      <ToggleAmenity
        id="accessible"
        label="Accessible"
        icon={Accessibility}
        checked={toggleState.accessible}
        onToggle={toggleAmenity}
      />
      <ToggleAmenity
        id="singleOccupancy"
        label="Single Occupancy"
        icon={DoorClosed}
        checked={toggleState.singleOccupancy}
        onToggle={toggleAmenity}
      />
      <ToggleAmenity
        id="unisex"
        label="Gender Neutral"
        icon={Transgender}
        checked={toggleState.unisex}
        onToggle={toggleAmenity}
      />
      <ToggleAmenity
        id="menstrualProductsAvailable"
        label="Menstrual Products"
        icon={Droplets}
        checked={toggleState.menstrualProductsAvailable}
        onToggle={toggleAmenity}
      />
      <ToggleAmenity
        id="babyChangingStation"
        label="Changing Station"
        icon={Baby}
        checked={toggleState.babyChangingStation}
        onToggle={toggleAmenity}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  amenityContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  listItemChecked: {
    borderColor: '#009966',
    backgroundColor: '#00996639',
  },
  amenityText: {
    fontSize: 13,
    fontWeight: 500,
  },
});
