import React from 'react';
import { Linking } from 'react-native'
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import SettingsSheet from './SettingsSheet';
import { describe, test, expect, jest } from '@jest/globals';
import BottomSheet, { BottomSheetView, BottomSheetHandleProps, BottomSheetHandle } from '@gorhom/bottom-sheet';
import { cacheDisabled, hapticsDisabled} from '@/utils/cache';

const sheetRef = React.createRef<BottomSheet>();


function renderSettingsSheet() {
  return render(
  <SettingsSheet sheetRef={sheetRef} />
  )
}

describe('General rendering', () => {

  test('renders settings sheet', async () => {
    await renderSettingsSheet();
  });
});

describe('Settings Toggles', () => {
  test('Haptic Feedback Starts Enabled', async () => {
    await renderSettingsSheet();
    const option = screen.getByLabelText('Haptic Feedback Toggle');
    expect(option).not.toBeSelected();
    expect(hapticsDisabled()).toBe(false);
  });

    test('Haptic Feedback Toggle Disables Haptics', async () => {
    await renderSettingsSheet();
    const option = screen.getByLabelText('Haptic Feedback Toggle');
    fireEvent(option, 'valueChange', false);
    expect(hapticsDisabled()).toBe(true);
  });

    test('Cache Restrooms Locally Starts Enabled', async () => {
    await renderSettingsSheet();
    const option = screen.getByLabelText('Cache Restrooms Locally Toggle');
    expect(option).not.toBeSelected();
    expect(cacheDisabled()).toBe(false)
  });

    test('Cache Restrooms Locally Toggle Disables Haptics', async () => {
    await renderSettingsSheet();
    const option = screen.getByLabelText('Cache Restrooms Locally Toggle');
    fireEvent(option, 'valueChange', false);
    expect(cacheDisabled()).toBe(true);
  });
});

describe('Link Check', () => {

  test('View Source on GitHub Links Correctly', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    
    await renderSettingsSheet();

    const link = screen.getByText('View Source on GitHub');
    fireEvent.press(link);
    await waitFor(() => expect(openURL).toHaveBeenCalledWith('https://github.com/heather-loll/115a-restroom-app'));
  });
});

