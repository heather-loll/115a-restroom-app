import { render, screen, fireEvent } from '@testing-library/react-native';
import AddRestroomSheet from './AddRestroomSheet';
import { describe, test, expect, jest } from '@jest/globals';
// import * as api from '@/utils/api';

describe('General rendering', () => {
  test('renders add restroom sheet', async () => {
    const closeSheet = jest.fn();
    await render(<AddRestroomSheet setAddRestroomSheetOpen={closeSheet} />);
  });
});

describe('Cleanliness options', () => {
  test('cleanliness option begins deselected', async () => {
    const closeSheet = jest.fn();
    await render(<AddRestroomSheet setAddRestroomSheetOpen={closeSheet} />);
    const option = screen.getByLabelText('Pristine cleanliness');
    expect(option).not.toBeSelected();
  });

  test('tapping cleanliness option selects it', async () => {
    const closeSheet = jest.fn();
    await render(<AddRestroomSheet setAddRestroomSheetOpen={closeSheet} />);
    const option = screen.getByLabelText('Pristine cleanliness');
    await fireEvent.press(option);
    expect(option).toBeChecked();
  });

  test('tapping selected cleanliness option deselects it', async () => {
    const closeSheet = jest.fn();
    await render(<AddRestroomSheet setAddRestroomSheetOpen={closeSheet} />);
    const option = screen.getByLabelText('Pristine cleanliness');
    await fireEvent.press(option);
    await fireEvent.press(option);
    expect(option).not.toBeChecked();
  });

  test('tapping alternate cleanliness option disables the first one', async () => {
    const closeSheet = jest.fn();
    await render(<AddRestroomSheet setAddRestroomSheetOpen={closeSheet} />);
    const option = screen.getByLabelText('Pristine cleanliness');
    await fireEvent.press(option);
    await fireEvent.press(screen.getByLabelText('Average cleanliness'));
    expect(option).not.toBeChecked();
  });
});

describe('Amenity options', () => {
  test('amenity options begin deselected', async () => {
    const closeSheet = jest.fn();
    await render(<AddRestroomSheet setAddRestroomSheetOpen={closeSheet} />);
    const option = screen.getByLabelText('Gender Neutral amenity');
    expect(option).not.toBeChecked();
  });

  test('amenity options are selected on press', async () => {
    const closeSheet = jest.fn();
    await render(<AddRestroomSheet setAddRestroomSheetOpen={closeSheet} />);
    const option = screen.getByLabelText('Gender Neutral amenity');
    await fireEvent.press(option);
    expect(option).toBeChecked();
  });

  test('selected amenity options are deselected on press', async () => {
    const closeSheet = jest.fn();
    await render(<AddRestroomSheet setAddRestroomSheetOpen={closeSheet} />);
    const option = screen.getByLabelText('Gender Neutral amenity');
    await fireEvent.press(option);
    await fireEvent.press(option);
    expect(option).not.toBeChecked();
  });

  test('can select multiple options', async () => {
    const closeSheet = jest.fn();
    await render(<AddRestroomSheet setAddRestroomSheetOpen={closeSheet} />);
    const option1 = screen.getByLabelText('Gender Neutral amenity');
    const option2 = screen.getByLabelText('Changing Station amenity');
    await fireEvent.press(option1);
    await fireEvent.press(option2);
    expect(option1).toBeChecked();
    expect(option2).toBeChecked();
  });
});

describe('Submit button', () => {
  //   test('submitting sends the restroom and closes the sheet', async () => {
  //     const closeSheet = jest.fn();
  //     await render(<AddRestroomSheet setAddRestroomSheetOpen={closeSheet} />);
  //
  //     await fireEvent.press(screen.getByLabelText('Pristine cleanliness'));
  //     await fireEvent.press(screen.getByText('Submit'));
  //
  //     expect(api.API_submitRestroom).toHaveBeenCalledWith(
  //       expect.any(Number),
  //       expect.any(Number),
  //       expect.any(String),
  //       3,
  //       expect.objectContaining({ accessible: false }),
  //     );
  //     expect(closeSheet).toHaveBeenCalledWith(false);
  //   });
});
