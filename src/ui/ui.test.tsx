import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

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
