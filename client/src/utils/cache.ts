import Constants, { ExecutionEnvironment } from 'expo-constants';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

const mmkv = isExpoGo ? null : require('react-native-mmkv');
const cache = mmkv?.createMMKV({ id: 'restrooms_cache' });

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
    cache?.set('all', JSON.stringify(value));
  },
};
