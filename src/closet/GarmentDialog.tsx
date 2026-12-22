import { Dialog } from '@reactive/silk-native';
import { StyleSheet, View } from 'react-native';

import { captureAndSave, takePhoto } from '../capture/capture';
import { StoredPhoto } from '../photos/StoredPhoto';
import { barePanel } from '../ui/barePanel';
import { BrushDab } from '../ui/BrushDab';
import { Notice } from '../ui/Notice';
import { Print, printWidth } from '../ui/Print';
import { Tag } from '../ui/Tag';
import { useWindowHeight } from '../ui/windowHeight';
import { spokenName, useGarment } from './garment';
import { removeGarment, retakeGarment } from './readGarments';
import { useClosetChange } from './useClosetChange';

/** The tags under the print, and the space around both. */
const AROUND_PRINT = 170;

/** One garment, large, to photograph again or take out of the closet. */
export function GarmentDialog({
  garmentId,
  open,
  onOpenChange,
}: {
  /** It still shows while the dialog fades out, removed by then or not. */
  readonly garmentId: string;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const garment = useGarment(garmentId);
  const maxHeight = useWindowHeight() - AROUND_PRINT;
  const { busy, notice, change, close } = useClosetChange(onOpenChange);
  // Also while it fades out: by then the garment may be removed.
  const inert = busy || !open;
  const retake = () =>
    void change(() => captureAndSave(takePhoto, ([photo]) => retakeGarment(garmentId, photo!)));
  const remove = () =>
    void change(() => {
      removeGarment(garmentId);
      return { saved: true, notice: null };
    });
  if (!garment) return null;
  const name = spokenName(garment.reading);
  return (
    <Dialog.Root open={open} onOpenChange={close}>
      <Dialog.Content style={[barePanel, styles.content]}>
        {/* Names the dialog for a screen reader; the photo already shows what it is. */}
        <Dialog.Title numberOfLines={1} style={styles.title}>
          {name}
        </Dialog.Title>
        <View>
          <Print
            size="opened"
            width={printWidth('opened', { drawn: 281, maxHeight })}
            tape
            tilt={-2}
          >
            <StoredPhoto id={garment.photoId} accessibilityLabel={name} />
          </Print>
          {notice && (
            <View style={styles.notice}>
              <Notice>{notice}</Notice>
            </View>
          )}
          <BrushDab
            icon="remove"
            accessibilityLabel="Close"
            disabled={inert}
            onPress={close}
            style={styles.close}
          />
        </View>
        <View style={styles.choices}>
          <Tag label="Retake" disabled={inert} onPress={retake} />
          <Tag label="Remove" tone="white" tilt={2} disabled={inert} onPress={remove} />
        </View>
      </Dialog.Content>
    </Dialog.Root>
  );
}

const styles = StyleSheet.create({
  content: { padding: 0, alignItems: 'center', gap: 40 },
  title: { position: 'absolute', left: 60, right: 60, top: 40, opacity: 0 },
  close: { position: 'absolute', right: -21, top: -24 },
  // Over the photo's foot, so that the choices under it stay where they are.
  notice: { position: 'absolute', left: -12, right: -12, bottom: 10 },
  choices: { flexDirection: 'row', justifyContent: 'center', gap: 20 },
});
