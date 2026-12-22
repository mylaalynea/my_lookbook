import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { DeviceEventEmitter, Keyboard } from 'react-native';

import type { Captured } from '../capture/capture';
import { discard } from '../capture/discard';
import { garmentStore } from '../closet/garment';
import { personStore } from '../person/person';
import { renderScreen } from '../testing/renderScreen';
import { AskScreen } from './AskScreen';
import { lookRequestStore } from './lookRequest';
import { chosenRequest } from './testing/chosenRequest';

const mockCapture = {
  takePhoto: jest.fn<() => Promise<Captured>>(),
  choosePhotos: jest.fn<(options: { multiple: boolean }) => Promise<Captured>>(),
};
jest.mock('../capture/capture', () => ({
  ...jest.requireActual<typeof import('../capture/capture')>('../capture/capture'),
  takePhoto: () => mockCapture.takePhoto(),
  choosePhotos: (options: { multiple: boolean }) => mockCapture.choosePhotos(options),
}));
jest.mock('../capture/discard', () => ({ discard: jest.fn() }));
const mockAskForLooks = jest.fn<typeof import('./looks').askForLooks>();
jest.mock('./looks', () => ({
  resumeLooks: () => {},
  askForLooks: (...idea: Parameters<typeof mockAskForLooks>) => mockAskForLooks(...idea),
}));

const person = { id: 'me', stillIds: ['s1'], filmedAt: 1 } as const;
const garment = {
  id: 'a',
  photoId: 'p',
  addedAt: 1,
  reading: { status: 'waiting' },
  removedAt: null,
} as const;

const taken = (...photos: string[]): Captured => ({ status: 'taken', photos, unreadable: 0 });
const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => fireEvent.press(button(name));
const textBox = () => screen.getByLabelText('Tell me, or send a picture');
const type = (words: string) => fireEvent.changeText(textBox(), words);
const discarded = () => jest.mocked(discard).mock.calls.map(([uri]) => uri);
const picture = () => screen.queryByLabelText('Your picture');

beforeEach(() => {
  localStorage.clear();
  jest.mocked(discard).mockReset();
  mockCapture.takePhoto.mockReset();
  mockCapture.choosePhotos.mockReset();
  mockAskForLooks.mockReset().mockResolvedValue('r1');
});

describe('during setup', () => {
  it('leads to filming when there is no person', async () => {
    garmentStore.put(garment);
    await renderScreen(<AskScreen />);
    expect(screen).toHavePathname('/film');
  });

  it('leads to adding clothes when there are none', async () => {
    personStore.put(person);
    await renderScreen(<AskScreen />);
    expect(screen).toHavePathname('/clothes');
  });
});

describe('after setup', () => {
  beforeEach(async () => {
    personStore.put(person);
    garmentStore.put(garment);
    await renderScreen(<AskScreen />);
  });

  it('does not ask with neither words nor a picture', async () => {
    expect(button('Show me 3 looks')).toBeDisabled();
    await type('  \n');
    expect(button('Show me 3 looks')).toBeDisabled();
  });

  it('asks with words only, opens the new request, and starts the next ask empty', async () => {
    await type(' Rooftop dinner ');
    await press('Show me 3 looks');
    expect(mockAskForLooks.mock.calls).toEqual([[{ words: 'Rooftop dinner', picture: null }]]);
    expect(screen).toHavePathnameWithParams('/looks?request=r1');
    await act(() => router.back());
    expect(textBox()).toHaveDisplayValue('');
  });

  it('asks with a picture only', async () => {
    mockCapture.takePhoto.mockResolvedValue(taken('file:dress.jpg'));
    await press('Camera');
    expect(picture()).toBeTruthy();
    await press('Show me 3 looks');
    expect(mockAskForLooks.mock.calls).toEqual([[{ words: '', picture: 'file:dress.jpg' }]]);
    expect(discarded()).toEqual(['file:dress.jpg']);
  });

  it('keeps one picture: a new one replaces it, and it can be removed', async () => {
    mockCapture.takePhoto.mockResolvedValue(taken('file:old.jpg'));
    mockCapture.choosePhotos.mockResolvedValue(taken('file:new.jpg'));
    await press('Camera');
    await press('Photos');
    expect(mockCapture.choosePhotos).toHaveBeenCalledWith({ multiple: false });
    expect(picture()).toHaveProp('source', [{ uri: 'file:new.jpg' }]);
    expect(discarded()).toEqual(['file:old.jpg']);
    await press('Remove the picture');
    expect(picture()).toBeNull();
    expect(discarded()).toEqual(['file:old.jpg', 'file:new.jpg']);
    expect(button('Show me 3 looks')).toBeDisabled();
  });

  it('keeps the picture when choosing another is canceled', async () => {
    mockCapture.choosePhotos.mockResolvedValueOnce(taken('file:dress.jpg'));
    mockCapture.choosePhotos.mockResolvedValueOnce({ status: 'canceled' });
    await press('Photos');
    await press('Photos');
    expect(picture()).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says what to do when the camera is refused, until a picture is added', async () => {
    mockCapture.takePhoto.mockResolvedValue({ status: 'blocked' });
    mockCapture.choosePhotos.mockResolvedValue(taken('file:dress.jpg'));
    await press('Camera');
    expect(screen.getByRole('alert')).toHaveTextContent(/can't use the camera/);
    await press('Photos');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the words and the picture, and says so, when the request can not be saved', async () => {
    jest.spyOn(console, 'error').mockReturnValueOnce(undefined);
    mockAskForLooks.mockRejectedValue(new Error('disk full'));
    mockCapture.takePhoto.mockResolvedValue(taken('file:dress.jpg'));
    await type('Rooftop dinner');
    await press('Camera');
    await press('Show me 3 looks');
    expect(screen.getByRole('alert')).toHaveTextContent(/couldn't be saved/);
    expect(screen).toHavePathname('/');
    expect(textBox()).toHaveDisplayValue('Rooftop dinner');
    expect(picture()).toBeTruthy();
    expect(discarded()).toEqual([]);
    expect(button('Show me 3 looks')).toBeEnabled();
  });

  it('takes nothing else in while the request is being saved', async () => {
    mockCapture.takePhoto.mockResolvedValue(taken('file:dress.jpg'));
    mockAskForLooks.mockReturnValue(new Promise(() => {}));
    await press('Camera');
    await press('Show me 3 looks');
    await press('Show me 3 looks');
    expect(mockAskForLooks).toHaveBeenCalledTimes(1);
    for (const each of screen.getAllByRole('button')) expect(each).toBeDisabled();
    expect(textBox()).toBeDisabled();
  });

  it('waits for the picture that is being added', async () => {
    mockCapture.choosePhotos.mockReturnValue(new Promise(() => {}));
    await type('Something like this');
    await press('Photos');
    expect(button('Show me 3 looks')).toBeDisabled();
  });

  it('leaves out the ways to other pages while the keyboard is open', async () => {
    await type('Rooftop dinner');
    await act(() => DeviceEventEmitter.emit('keyboardWillShow'));
    expect(screen.queryByRole('button', { name: 'Lookbook' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Closet' })).toBeNull();
    expect(textBox()).toHaveDisplayValue('Rooftop dinner');
    await act(() => DeviceEventEmitter.emit('keyboardWillHide'));
    expect(button('Lookbook')).toBeEnabled();
    expect(button('Closet')).toBeEnabled();
  });

  it('puts the keyboard away when asking', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss');
    await type('Rooftop dinner');
    expect(dismiss).not.toHaveBeenCalled();
    await press('Show me 3 looks');
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Lookbook', '/lookbook'],
    ['Closet', '/closet'],
  ])('opens %s', async (tag, path) => {
    await press(tag);
    expect(screen).toHavePathname(path);
  });
});

describe('the way back to looks', () => {
  const ready = { status: 'ready', photoId: 'p' } as const;
  const failed = { status: 'failed' } as const;
  const done = { safe: ready, bolder: failed, adventurous: ready };
  const wayBack = () => screen.queryByRole('button', { name: /^See my looks/ });

  beforeEach(() => {
    personStore.put(person);
    garmentStore.put(garment);
  });

  it('is absent until something was asked', async () => {
    await renderScreen(<AskScreen />);
    expect(wayBack()).toBeNull();
  });

  it('opens looks that are still developing', async () => {
    lookRequestStore.put(chosenRequest({ id: 'r1', pictures: { safe: ready } }));
    await renderScreen(<AskScreen />);
    expect(screen.getByText('Developing')).toBeTruthy();
    await press('See my looks, still developing');
    expect(screen).toHavePathnameWithParams('/looks?request=r1');
  });

  it('says when every look is done or failed', async () => {
    lookRequestStore.put(chosenRequest({ pictures: done }));
    await renderScreen(<AskScreen />);
    expect(screen.getByText('See my looks')).toBeTruthy();
  });

  it('goes with the newest request only, and ends when a look is chosen', async () => {
    lookRequestStore.put(chosenRequest({ id: 'old', askedAt: 1, pictures: done }));
    const newest = chosenRequest({ id: 'new', askedAt: 2, pictures: done });
    lookRequestStore.put(newest);
    await renderScreen(<AskScreen />);
    await press('See my looks');
    expect(screen).toHavePathnameWithParams('/looks?request=new');

    await act(() => {
      lookRequestStore.put({ ...newest, savedMood: 'safe' });
      router.back();
    });
    expect(wayBack()).toBeNull();
  });

  it('is left out while the keyboard is open', async () => {
    lookRequestStore.put(chosenRequest({ pictures: done }));
    await renderScreen(<AskScreen />);
    await act(() => DeviceEventEmitter.emit('keyboardWillShow'));
    expect(wayBack()).toBeNull();
  });
});
