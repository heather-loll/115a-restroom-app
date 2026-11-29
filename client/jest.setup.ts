import * as api from '@/utils/api';

const mockRestroom: Restroom = {
  restroomId: 'test-1',
  name: 'Test Cafe',
  address: '1 Test St, Santa Cruz, CA',
  longitude: -122.03,
  latitude: 36.97,
  amenities: {
    cleanliness: 3,
    paymentRequired: false,
    accessible: true,
    unisex: true,
    singleOccupancy: false,
    menstrualProductsAvailible: false,
    babyChangingStation: false,
  },
  reports: {
    busy: false,
    broken: true,
    nonexistent: false,
  },
};

// API Mocking
beforeEach(() => {
  // jest.mocked(api.API_submitRestroom).mockResolvedValue(null);
  // jest.mocked(api.API_getRestrooms).mockResolvedValue([mockRestroom]);
});

type Props = { children?: React.ReactNode };

type Handle = {
  expand: () => void;
  collapse: () => void;
  close: () => void;
  forceClose: () => void;
  snapToIndex: (index: number) => void;
};

jest.mock('@gorhom/bottom-sheet', () => {
  const React = require('react') as typeof import('react');
  const { View, TextInput } = require('react-native');

  const BottomSheet = React.forwardRef<Handle, Props>(({ children }, ref) => {
    React.useImperativeHandle(ref, () => ({
      expand: () => {},
      collapse: () => {},
      close: () => {},
      forceClose: () => {},
      snapToIndex: () => {},
    }));
    return React.createElement(View, null, children);
  });

  const passthrough = ({ children }: Props) => React.createElement(View, null, children);

  return {
    __esModule: true,
    default: BottomSheet,
    BottomSheetView: passthrough,
    BottomSheetScrollView: passthrough,
    BottomSheetBackdrop: () => null,
    BottomSheetHandle: () => null,
    BottomSheetTextInput: TextInput,
  };
});

jest.mock('react-native-mmkv', () => {
  const React = require('react') as typeof import('react');
  const store = new Map<string, string | number | boolean>();

  const createMMKV = () => ({
    set: (key: string, value: string | number | boolean) => {
      store.set(key, value);
    },
    getString: (key: string) => store.get(key) as string | undefined,
    getNumber: (key: string) => store.get(key) as number | undefined,
    getBoolean: (key: string) => store.get(key) as boolean | undefined,
    contains: (key: string) => store.has(key),
    remove: (key: string) => store.delete(key),
    delete: (key: string) => store.delete(key),
    clearAll: () => store.clear(),
    getAllKeys: () => Array.from(store.keys()),
  });

  const makeHook =
    <T>() =>
    (key: string) => {
      const [value, setValue] = React.useState<T | undefined>(store.get(key) as T | undefined);
      const set = (next: T | undefined) => {
        if (next === undefined) store.delete(key);
        else store.set(key, next as string | number | boolean);
        setValue(next);
      };
      return [value, set] as const;
    };

  return {
    createMMKV,
    MMKV: jest.fn(createMMKV),
    useMMKVBoolean: makeHook<boolean>(),
    useMMKVString: makeHook<string>(),
    useMMKVNumber: makeHook<number>(),
  };
});

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));

jest.mock('sonner-native', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
    info: jest.fn(),
    warning: jest.fn(),
    dismiss: jest.fn(),
  },
  Toaster: () => null,
}));

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  getForegroundPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  getCurrentPositionAsync: jest.fn().mockResolvedValue({
    coords: { latitude: 37.0, longitude: -122.0 },
  }),
  reverseGeocodeAsync: jest
    .fn()
    .mockResolvedValue([
      { street: '1 Test St', city: 'Santa Cruz', region: 'CA', postalCode: '95064' },
    ]),
  Accuracy: { Balanced: 3, High: 4 },
}));
