import { useState } from 'react';
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet';
import { StyleSheet, View, Text, Switch, Pressable, Linking, Alert } from 'react-native';
import { restroomsCache, useMMKVBoolean } from '../utils/cache';

function Setting({
  text,
  subtext,
  mmkvState,
  onToggle = () => {},
}: {
  text: string;
  subtext?: string;
  mmkvState: [boolean | undefined, (v: any) => void];
  onToggle?: (b: boolean) => void;
}) {
  const [switched, setSwitched] = mmkvState;

  const switchAction = (value: boolean) => {
    setSwitched(value);
    onToggle(value);
  };

  return (
    <View style={styles.settingEntry}>
      <View>
        <Text style={styles.settingText}>{text}</Text>
        {subtext && <Text style={styles.settingSubtext}>{subtext}</Text>}
      </View>
      <View>
        <Switch
          value={switched ?? true}
          onValueChange={switchAction}
          trackColor={{ true: '#009966' }}
        />
      </View>
    </View>
  );
}

export default function SettingsSheet({
  sheetRef,
}: {
  sheetRef: React.RefObject<BottomSheet | null>;
}) {
  return (
    <BottomSheet ref={sheetRef} snapPoints={['93%']} index={-1} enablePanDownToClose={true}>
      <BottomSheetView style={styles.sheetContainer}>
        <Text style={styles.sheetHeader}>Settings</Text>
        <Setting
          text="Cache Restrooms Locally"
          subtext="Disabling this will clear the cache"
          mmkvState={useMMKVBoolean('settings.cacheEnabled')}
          onToggle={value => {
            if (!value) {
              restroomsCache.set([]);
            }
          }}
        />
        {/*<Setting
          text="Remember Filter Preferences"
          mmkvState={useMMKVBoolean('settings.rememberFilterPreference')}
        />*/}
        <Setting text="Haptic Feedback" mmkvState={useMMKVBoolean('settings.hapticsEnabled')} />
        <Text style={styles.creditsHeader}>App Development Team</Text>
        <Text style={styles.creditsNames}>
          Heather Hernandez, Callie Zwicker, Thalia Eischeid, Constance Arcos Escobar
        </Text>

        <Text style={styles.creditsCourse}>Made for CSE 115A @ UCSC</Text>
        <Pressable
          onPress={async () => {
            const url = 'https://github.com/heather-loll/115a-restroom-app';
            const supported = await Linking.canOpenURL(url);
            if (supported) {
              await Linking.openURL(url);
            } else {
              Alert.alert(`Cannot open this URL: ${url}`);
            }
          }}>
          <Text style={styles.creditsSource}>View Source on GitHub</Text>
        </Pressable>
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
    marginBottom: 4,
  },
  settingEntry: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eeeeee',
    paddingBlock: 12,
  },
  settingText: {
    fontSize: 16,
    fontWeight: 500,
  },
  settingSubtext: {
    color: '#aaaaaa',
    paddingBlockStart: 4,
  },
  creditsHeader: {
    fontWeight: 600,
    fontSize: 16,
    textAlign: 'center',
    marginBlockStart: 24,
    marginBlockEnd: 8,
  },
  creditsNames: {
    color: '#888888',
    fontSize: 14,
    textAlign: 'center',
    marginBlockEnd: 12,
  },
  creditsCourse: {
    color: '#aaaaaa',
    fontSize: 12,
    textAlign: 'center',
    marginBlockEnd: 2,
  },
  creditsSource: {
    color: '#aaaaaa',
    fontSize: 12,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});
