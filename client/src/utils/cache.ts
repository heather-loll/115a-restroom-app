import Constants, { ExecutionEnvironment } from 'expo-constants';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

const mmkv = isExpoGo ? null : require('react-native-mmkv');
const cache = mmkv?.createMMKV({ id: 'restrooms_cache' });
const global = mmkv?.createMMKV();

export const useMMKVBoolean: (key: string) => [boolean | undefined, (v: any) => void] = mmkv
  ? mmkv.useMMKVBoolean
  : () => [undefined, () => {}];

export const restroomsCache = {
  get(): Restroom[] | null {
    try {
      return JSON.parse(cache?.getString('all') ?? 'null');
    } catch {
      return null;
    }
  },
  set(value: Restroom[]) {
    const cacheEnabled = isExpoGo ? undefined : global.getBoolean('settings.cacheEnabled');
    if (cacheEnabled === false) return;

    cache?.set('all', JSON.stringify(value));
  },
};
export const cacheDisabled = () => {
    const cacheEnabled = isExpoGo ? undefined : global.getBoolean('settings.cacheEnabled');
    return cacheEnabled === false;
};

export const hapticsDisabled = () => {
  const hapticsEnabled = isExpoGo ? undefined : global.getBoolean('settings.hapticsEnabled');
  return hapticsEnabled === false;
};
