import { Dialog } from '@reactive/silk-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { captureNotice, choosePhotos, takePhoto, type Captured } from '../capture/capture';
import { Notice } from '../ui/Notice';
import { StitchedPaper } from '../ui/StitchedPaper';
import { Tag } from '../ui/Tag';
import { addGarments } from './readGarments';

/**
 * Asks where the photos come from and adds them to the closet. It stays open until they are in,
 * and longer when there is something to say about them.
 */
export function AddClothesSheet({
  open,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const insets = useSafeAreaInsets();
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // The sheet stays open under the camera and the photo library: iOS shows them on top of it, and
  // closing it first would close them too.
  const addFrom = async (capture: () => Promise<Captured>) => {
    setAdding(true);
    setNotice(null);
    const result = await addCaptured(capture);
    setAdding(false);
    setNotice(result.notice);
    onOpenChange(result.stayOpen);
  };
  const close = () => {
    // The photos under way decide whether it closes, so they can't close or reopen it later.
    if (adding) return;
    setNotice(null);
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={close}>
      <Dialog.Content
        placement="bottom"
        style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) }]}
      >
        {notice && <Notice>{notice}</Notice>}
        <StitchedPaper style={styles.paper}>
          <Dialog.Title>Add clothes</Dialog.Title>
          <View style={styles.sources}>
            <Tag label="Camera" disabled={adding} onPress={() => void addFrom(takePhoto)} />
            <Tag
              label="Photos"
              tilt={2}
              disabled={adding}
              onPress={() => void addFrom(() => choosePhotos({ multiple: true }))}
            />
          </View>
        </StitchedPaper>
      </Dialog.Content>
    </Dialog.Root>
  );
}

/** Stays open unless photos were added and there is nothing to tell the person. */
async function addCaptured(
  capture: () => Promise<Captured>,
): Promise<{ readonly stayOpen: boolean; readonly notice: string | null }> {
  try {
    const captured = await capture();
    if (captured.status === 'taken') await addGarments(captured.photos);
    const notice = captureNotice(captured);
    return { stayOpen: captured.status !== 'taken' || notice !== null, notice };
  } catch (error) {
    console.error('Could not add clothes', error);
    return { stayOpen: true, notice: "Those photos couldn't be saved. Try again." };
  }
}

const styles = StyleSheet.create({
  // The stitched paper is the sheet, so Silk's own panel doesn't show.
  sheet: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    boxShadow: 'none',
    overflow: 'visible',
    maxWidth: 440,
    paddingHorizontal: 18,
    paddingTop: 22,
    gap: 14,
  },
  paper: { gap: 14 },
  sources: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
});
