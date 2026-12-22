import { DataProvider } from '@data-client/react';
import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, waitFor } from '@testing-library/react-native';

import { locatePhoto, savePhoto } from './photoStore';
import { StoredPhoto } from './StoredPhoto';

function draw(id: string) {
  return render(
    <DataProvider>
      <StoredPhoto id={id} style={{ width: 80, height: 100 }} accessibilityLabel="Rust dress" />
    </DataProvider>,
  );
}

describe('StoredPhoto', () => {
  it('draws the photo with its label', async () => {
    const id = await savePhoto('data:image/jpeg;base64,/9j/2Q==');
    const uri = await locatePhoto(id);
    await draw(id);
    await waitFor(() =>
      expect(screen.getByLabelText('Rust dress').props.source).toEqual([
        expect.objectContaining({ uri }),
      ]),
    );
  });

  it('leaves the frame empty and reports a photo that is gone', async () => {
    const report = jest.spyOn(console, 'error').mockImplementation(() => {});
    await draw('gone');
    await waitFor(() =>
      expect(report).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringContaining('No photo gone') }),
      ),
    );
    expect(screen.getByLabelText('Rust dress').props.source).toEqual([]);
    report.mockRestore();
  });
});
