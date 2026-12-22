import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { DeviceEventEmitter, ScrollView, View } from 'react-native';

import { BrushButton } from './BrushButton';
import { PrintChoice } from './PrintChoice';
import { renderUi } from './testing/renderUi';
import { Screen } from './Screen';
import { Tag } from './Tag';
import { Wordmark } from './Wordmark';

describe.each([
  ['BrushButton', BrushButton],
  ['Tag', Tag],
])('%s', (_name, Button) => {
  it('is a button named by its label, and presses', async () => {
    const onPress = jest.fn();
    await renderUi(<Button label="Go" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not press while disabled', async () => {
    const onPress = jest.fn();
    await renderUi(<Button label="Go" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Go' });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });
});

describe('Tag', () => {
  it('is read out by its spoken label when it has one', async () => {
    await renderUi(
      <Tag label="Change" accessibilityLabel="Change your video" onPress={jest.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Change your video' })).toBeTruthy();
  });
});

describe('PrintChoice', () => {
  it('says whether it is the chosen one, and presses', async () => {
    const onPress = jest.fn();
    await renderUi(
      <>
        <PrintChoice label="Safe" selected onPress={jest.fn()} />
        <PrintChoice
          label="Bolder"
          accessibilityLabel="Bolder, failed"
          selected={false}
          onPress={onPress}
        />
      </>,
    );
    expect(screen.getByRole('radio', { name: 'Safe' })).toBeChecked();
    const other = screen.getByRole('radio', { name: 'Bolder, failed' });
    expect(other).not.toBeChecked();
    await fireEvent.press(other);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('Screen', () => {
  it('lifts its footer above the keyboard, and puts it back', async () => {
    await renderUi(<Screen footer={<View testID="footer" />}>{null}</Screen>);
    const page = screen.getByTestId('footer').parent!.parent!;
    const layout = { x: 0, y: 0, width: 393, height: 852 };
    await fireEvent(page, 'layout', { nativeEvent: { layout }, persist: () => {} });
    const keyboard = { endCoordinates: { screenX: 0, screenY: 516, width: 393, height: 336 } };
    await act(async () => DeviceEventEmitter.emit('keyboardWillShow', keyboard));
    // The footer's own margin, 34 with this safe area, goes under the keyboard, but for 10.
    expect(page).toHaveStyle({ paddingBottom: 852 - 516 - 24 });
    await act(async () => DeviceEventEmitter.emit('keyboardWillHide', keyboard));
    expect(page).toHaveStyle({ paddingBottom: 0 });
  });

  it('keeps the end of the page in view while the keyboard is open', async () => {
    const scrollToEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd').mockReset();
    await renderUi(<Screen title="My closet">{null}</Screen>);
    const page = screen.getByRole('header', { name: 'My closet' }).parent!.parent!;
    const grow = (height: number) => fireEvent(page, 'contentSizeChange', 393, height);

    await grow(500);
    expect(scrollToEnd).not.toHaveBeenCalled();

    await act(async () => DeviceEventEmitter.emit('keyboardDidShow'));
    expect(scrollToEnd).toHaveBeenCalledTimes(1);

    await grow(600);
    expect(scrollToEnd).toHaveBeenCalledTimes(2);

    // The page grows back as the keyboard leaves, and stays where it is.
    await act(async () => DeviceEventEmitter.emit('keyboardWillHide'));
    await grow(900);
    expect(scrollToEnd).toHaveBeenCalledTimes(2);
    scrollToEnd.mockRestore();
  });

  it.each([
    ['words', 'My closet', 'My closet'],
    ['the lettering', <Wordmark key="title" />, 'My Lookbook'],
  ])('reads %s out as its heading', async (_kind, title, name) => {
    await renderUi(<Screen title={title}>{null}</Screen>);
    expect(screen.getByRole('header', { name })).toBeTruthy();
  });

  it('has a back arrow only when there is a way back', async () => {
    const onBack = jest.fn();
    const { rerender } = await renderUi(<Screen title="My closet">{null}</Screen>);
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    await rerender(
      <Screen title="My closet" onBack={onBack}>
        {null}
      </Screen>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
