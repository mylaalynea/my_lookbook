import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { choosePhotos, takePhoto, type Captured } from '../capture/capture';
import { renderScreen } from '../testing/renderScreen';
import { AddClothesSheet } from './AddClothesSheet';
import { addGarments } from './readGarments';

jest.mock('../capture/capture', () => ({
  ...jest.requireActual<object>('../capture/capture'),
  takePhoto: jest.fn(),
  choosePhotos: jest.fn(),
}));
jest.mock('./readGarments', () => ({
  ...jest.requireActual<object>('./readGarments'),
  addGarments: jest.fn(),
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
const choose = async (captured: Captured) => {
  jest.mocked(choosePhotos).mockResolvedValue(captured);
  await pressIn('Photos');
};

beforeEach(() => {
  onOpenChange.mockReset();
  jest.mocked(addGarments).mockReset().mockResolvedValue();
  jest.mocked(takePhoto).mockReset();
  jest.mocked(choosePhotos).mockReset();
});

describe('AddClothesSheet', () => {
  it('adds the photos and asks to close', async () => {
    await choose({ status: 'taken', photos: ['a', 'b'], unreadable: 0 });
    expect(addGarments).toHaveBeenCalledWith(['a', 'b']);
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });

  it('adds what could be opened, and stays to say what could not', async () => {
    await choose({ status: 'taken', photos: ['a'], unreadable: 2 });
    expect(addGarments).toHaveBeenCalledWith(['a']);
    expect(screen.getByText(/^2 files couldn't be opened/)).toBeTruthy();
    expect(onOpenChange.mock.calls).toEqual([[true]]);
  });

  it('stays for another try after canceling', async () => {
    await choose({ status: 'canceled' });
    expect(addGarments).not.toHaveBeenCalled();
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    expect(tag('Photos')).toBeEnabled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says what to do when the camera is not allowed', async () => {
    jest.mocked(takePhoto).mockResolvedValue({ status: 'blocked' });
    await pressIn('Camera');
    expect(screen.getByText(/allow Camera/)).toBeTruthy();
    expect(onOpenChange.mock.calls).toEqual([[true]]);
  });

  it('says so when the photos can not be saved', async () => {
    jest.spyOn(console, 'error').mockImplementationOnce(() => {});
    jest.mocked(addGarments).mockRejectedValue(new Error('disk full'));
    await choose({ status: 'taken', photos: ['a'], unreadable: 0 });
    expect(screen.getByText(/couldn't be saved/)).toBeTruthy();
    expect(onOpenChange.mock.calls).toEqual([[true]]);
  });

  it('opens the camera or the library once at a time, and stays open meanwhile', async () => {
    jest.mocked(takePhoto).mockReturnValue(new Promise(() => {}));
    await pressIn('Camera');
    expect(tag('Camera')).toBeDisabled();
    expect(tag('Photos')).toBeDisabled();
    await dismiss();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('forgets what it said once it is closed', async () => {
    await choose({ status: 'taken', photos: ['a'], unreadable: 1 });
    await dismiss();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
