import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { type PickedPhotos, pickPhotos } from '../capture/capture';
import { renderScreen } from '../testing/renderScreen';
import { AddClothesSheet } from './AddClothesSheet';
import { addGarment } from './readGarments';

jest.mock('../capture/capture', () => ({
  ...jest.requireActual<object>('../capture/capture'),
  pickPhotos: jest.fn(),
}));
jest.mock('./readGarments', () => ({
  ...jest.requireActual<object>('./readGarments'),
  addGarment: jest.fn(),
}));

const onOpenChange = jest.fn();
const tag = (name: 'Camera' | 'Photos') => screen.getByRole('button', { name });

/** What a tap beside the sheet, a drag or Escape does. */
async function dismiss() {
  const [modal] = screen.container.queryAll((element) => element.type === 'Modal');
  await fireEvent(modal!, 'requestClose');
}

async function pressIn(source: 'Camera' | 'Photos') {
  await renderScreen(<AddClothesSheet open onOpenChange={onOpenChange} />);
  await fireEvent.press(tag(source));
}
const choose = async (picked: PickedPhotos) => {
  jest.mocked(pickPhotos).mockResolvedValue(picked);
  await pressIn('Photos');
};

beforeEach(() => {
  onOpenChange.mockReset();
  jest.mocked(addGarment).mockReset().mockResolvedValue();
  jest.mocked(pickPhotos).mockReset();
});

describe('AddClothesSheet', () => {
  it('closes once the photos are picked, while they are still being opened', async () => {
    await choose({ status: 'taken', photos: [new Promise(() => {})] });
    expect(pickPhotos).toHaveBeenCalledWith('library');
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });

  it('stays for another try after canceling', async () => {
    await choose({ status: 'canceled' });
    expect(addGarment).not.toHaveBeenCalled();
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    expect(tag('Photos')).toBeEnabled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says what to do when the camera is not allowed', async () => {
    jest.mocked(pickPhotos).mockResolvedValue({ status: 'blocked' });
    await pressIn('Camera');
    expect(screen.getByText(/allow Camera/)).toBeTruthy();
    expect(onOpenChange.mock.calls).toEqual([[true]]);
  });

  it('opens the camera or the library once at a time, and stays open meanwhile', async () => {
    jest.mocked(pickPhotos).mockReturnValue(new Promise(() => {}));
    await pressIn('Camera');
    expect(tag('Camera')).toBeDisabled();
    expect(tag('Photos')).toBeDisabled();
    await dismiss();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('forgets what it said once it is closed', async () => {
    await choose({ status: 'blocked' });
    await dismiss();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
