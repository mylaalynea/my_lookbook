import { Dialog } from '@reactive/silk-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { barePanel } from '../ui/barePanel';
import { Notice } from '../ui/Notice';
import { StitchedPaper } from '../ui/StitchedPaper';
import { Tag } from '../ui/Tag';
import { useAddClothes } from './adding';
import { useClosetChange } from './useClosetChange';

/** Asks where the photos come from. It closes once they are picked, and they are added after that. */
export function AddClothesSheet({
  open,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const insets = useSafeAreaInsets();
  const { busy, notice, change, close } = useClosetChange(onOpenChange);
  const addClothes = useAddClothes();
  const addFrom = (source: 'camera' | 'library') => void change(() => addClothes(source));

  return (
    <Dialog.Root open={open} onOpenChange={close}>
      <Dialog.Content
        placement="bottom"
        style={[barePanel, styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) }]}
      >
        {notice && <Notice>{notice}</Notice>}
        <StitchedPaper style={styles.paper}>
          <Dialog.Title>Add clothes</Dialog.Title>
          <View style={styles.sources}>
            <Tag label="Camera" disabled={busy} onPress={() => addFrom('camera')} />
            <Tag label="Photos" tilt={2} disabled={busy} onPress={() => addFrom('library')} />
          </View>
        </StitchedPaper>
      </Dialog.Content>
    </Dialog.Root>
  );
}

const styles = StyleSheet.create({
  sheet: {
    maxWidth: 440,
    paddingHorizontal: 18,
    paddingTop: 22,
    gap: 14,
  },
  paper: { gap: 14 },
  sources: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
});
