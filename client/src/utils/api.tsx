import { get, post } from './http';
import { restroomsCache } from './cache';
import { errorToast } from './toast';

import { useRestrooms } from './stores';

// Error unwrapping: always returns an array of [ResponseObject?, Error?]
// If there's no error, it will be [ResponseObject, null]
// If there is an error, it will be [null, Error]

// Style guide: All exported functions should begin with "API_" and then be camel cased
// This makes it clear what is making API calls vs ordinary function calls

export const API_getRestrooms = async (
  longitude: number,
  latitude: number,
  radius_meters?: number,
): Promise<Restroom[]> => {
  const [data, error] = await get<GetRestroomsAPIResponse>('/restrooms/nearby', {
    longitude,
    latitude,
    radius_meters,
  });

  if (error || !data) {
    const cachedRestrooms = restroomsCache.get();
    if (cachedRestrooms === null) {
      // API error and cache miss !!
      errorToast('A network error occured!');
      return [];
    } else {
      return cachedRestrooms;
    }
  }

  restroomsCache.set(data.restrooms);
  return data.restrooms;
};

export const API_submitRestroom = async (
  name: string,
  longitude: number,
  latitude: number,
  address: string | undefined,
  cleanliness: 1 | 2 | 3 | undefined = undefined,
  amenities: AmenitiesList,
): Promise<Restroom | null> => {
  const tempAmenities = { ...amenities };
  if (cleanliness) {
    tempAmenities.cleanliness = cleanliness;
  }
  const [data, error] = await post<any>('/restrooms', {
    name,
    longitude,
    latitude,
    address,
    amenities: tempAmenities,
  });

  if (error || !data) {
    return null;
  }

  const restrooms = useRestrooms.get();
  useRestrooms.set([data.restroom, ...restrooms]);

  return data;
};

export const API_rateRestroom = async (
  restroomId: string,
  cleanliness: 0 | 1 | 2 | 3,
): Promise<boolean> => {
  const [data, error] = await post(`/restrooms/${restroomId}/ratings`, {
    cleanliness,
  });

  if (error || !data) {
    return false;
  }

  const restrooms = useRestrooms.get();
  const idx = restrooms.findIndex(i => i.restroomId === restroomId);

  if (idx >= 0) {
    useRestrooms.set(restrooms.with(idx, data.restroom));
  }

  return true;
};

export const API_updateAmenities = async (
  restroomId: string,
  name: string,
  amenities: amenityFilters | AmenitiesList,
): Promise<boolean> => {
  const [data, error] = await post(`/restrooms/amend`, {
    restroomId,
    name,
    amenities,
  });

  if (error || !data) {
    return false;
  }

  const restrooms = useRestrooms.get();
  const idx = restrooms.findIndex(i => i.restroomId === restroomId);

  if (idx >= 0) {
    useRestrooms.set(restrooms.with(idx, data.restroom));
  }

  return true;
};

export const API_reportRestroom = async (
  restroomId: string,
  report: 'broken' | 'busy' | 'nonexistent',
  value: boolean,
): Promise<boolean> => {
  const [data, error, status] = await post(`/restrooms/${restroomId}/report`, {
    reports: {
      [report]: value,
    },
  });

  const restrooms = useRestrooms.get();
  const idx = restrooms.findIndex(i => i.restroomId === restroomId);

  if (status === 200) {
    useRestrooms.set(restrooms.toSpliced(idx, 1));
  } else if (idx >= 0) {
    useRestrooms.set(restrooms.with(idx, data.restroom));
  }

  return !error;
};
