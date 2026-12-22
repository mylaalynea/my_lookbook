import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { Notice } from './Notice';
import { renderUi } from './testing/renderUi';

describe('Notice', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('is read out when it appears, and again only when it says something else', async () => {
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      .mockImplementation(() => {});
    const { rerender } = await renderUi(<Notice>Turn on the camera</Notice>);
    await rerender(<Notice>Turn on the camera</Notice>);
    await rerender(<Notice>Choose another picture</Notice>);
    expect(announce.mock.calls.map(([words]) => words)).toEqual([
      'Turn on the camera',
      'Choose another picture',
    ]);
    expect(screen.getByRole('alert')).toBeTruthy();
  });
});
