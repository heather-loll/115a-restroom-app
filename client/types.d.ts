type Point = {
  latitude: number;
  longitude: number;
};

interface Restroom extends Point {
  restroomId: string;
  name: string | null;
  address?: string;
  amenities: AmenitiesList;
  reports?: {
    busy: boolean;
    broken: boolean;
    nonexistent: boolean;
  };
}

type AmenitiesList = {
  cleanliness?: number;
  paymentRequired?: boolean;
  accessible?: boolean;
  unisex?: boolean;
  singleOccupancy?: boolean;
  menstrualProductsAvailable?: boolean;
  babyChangingStation?: boolean;
};

type amenityFilters = {
  paymentRequired: boolean;
  accessible: boolean;
  unisex: boolean;
  singleOccupancy: boolean;
  menstrualProductsAvailable: boolean;
  babyChangingStation: boolean;
};

type AmenityId =
  | 'paymentRequired'
  | 'accessible'
  | 'unisex'
  | 'singleOccupancy'
  | 'menstrualProductsAvailable'
  | 'babyChangingStation';

interface GetRestroomsAPIResponse {
  restrooms: Restroom[];
  search: {
    latitude: number;
    longitude: number;
    radiusMeters?: number;
  };
}
