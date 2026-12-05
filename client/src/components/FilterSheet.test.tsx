import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import FilterSheet from './FilterSheet';
import { describe, test, expect, jest } from '@jest/globals';
import BottomSheet, { BottomSheetView, BottomSheetHandleProps, BottomSheetHandle } from '@gorhom/bottom-sheet';

const sheetRef = React.createRef<BottomSheet>();

const defaultFilters = {
  paymentRequired: false,
  accessible: false,
  unisex: false,
  singleOccupancy: false,
  menstrualProductsAvailible: false,
  babyChangingStation: false,
}

function renderFilterSheet() {
  return render(
  <FilterSheet setFilterSheetOpen={jest.fn()} applied={defaultFilters} setApplied={jest.fn()} />
  )
}

describe('General Rendering', () => {

  test('Renders Filter Sheet', async () => {
    await renderFilterSheet();
  });
});