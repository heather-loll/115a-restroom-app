import { render, screen } from '@testing-library/react-native';
import BottomNav from './BottomNav';
import { describe, test, expect, jest } from '@jest/globals';

import { amenityFilters } from './FilterSheet';

const defaultFilters = {
  paymentRequired: false,
  accessible: false,
  unisex: false,
  singleOccupancy: false,
  menstrualProductsAvailible: false,
  babyChangingStation: false,
}

function renderBottomNav() {
  return render(
  <BottomNav amenitiesApplied={defaultFilters} setAmenitiesApplied={jest.fn()}/>
  )
}

test('shows add restroom button', async () => {
  await renderBottomNav();
  screen.getByText('Add Restroom');
});

test('shows settings button', async () => {
  await renderBottomNav();
  screen.getByLabelText('Open settings');
});

test('shows filter button', async () => {
  await renderBottomNav();
  screen.getByLabelText('Open filter options');
});
