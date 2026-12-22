import { expect, test } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { brush, tagRing } from '../../../assets/ui';
import { Art } from './Art';

// React Native on iOS starts from the file's size in pixels, which only a width and height replace.
test('a picture that stretches takes its size from its parent', async () => {
  const { root } = await render(<Art art={brush} style={StyleSheet.absoluteFill} />);
  expect(root).toHaveStyle({ width: '100%', height: '100%' });
});

test('any other picture is drawn at its own size', async () => {
  const { root } = await render(<Art art={tagRing} />);
  expect(root).toHaveStyle({ width: tagRing.width, height: tagRing.height });
});
