import { Heading, Text } from '@reactive/silk-native';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BrushButton } from '../ui/BrushButton';
import { Icon } from '../ui/Icon';
import { Handwriting, MAX_SCRIPT_SCALE } from '../ui/parts/Handwriting';
import { useBrandColor } from '../ui/parts/useBrandColor';
import { Screen } from '../ui/Screen';
import { Springy } from '../ui/Springy';
import { StitchedPaper } from '../ui/StitchedPaper';
import { AddClothesSheet } from './AddClothesSheet';
import { useAdding } from './adding';
import { AddingStatus } from './AddingStatus';
import { useCloset } from './garment';
import { GarmentGrid } from './GarmentGrid';
import { missingKind, type NeededKind } from './missingKind';

/** The second step of setup. My closet is where clothes are added later. */
export function ClothesScreen() {
  const garments = useCloset();
  const { left } = useAdding();
  const [sheetOpen, setSheetOpen] = useState(false);
  // One still on its way may be it.
  const missing = left === 0 ? missingKind(garments) : null;
  return (
    <>
      <Screen
        title="Now, your clothes"
        intro="Take photos of clothes you own. You can add more later in My closet."
        onBack={() => router.push('/film')}
        footer={
          <>
            <AddingStatus />
            <BrushButton
              label="That’s my closet"
              disabled={garments.length === 0}
              onPress={() => router.replace('/')}
            />
          </>
        }
      >
        <GarmentGrid
          garments={garments}
          developing={left}
          taped
          note={missing && <MissingNote kind={missing} />}
        >
          <AddMoreTile onPress={() => setSheetOpen(true)} />
        </GarmentGrid>
      </Screen>
      <AddClothesSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </>
  );
}

function AddMoreTile({ onPress }: { readonly onPress: () => void }) {
  const color = useBrandColor();
  return (
    <Springy accessibilityLabel="Add more" onPress={onPress} tilt={-2}>
      <StitchedPaper size="tile" style={styles.tile}>
        <Icon name="camera" size={36} color="accent" />
        <Handwriting size={22} color={color('text')}>
          Add more
        </Handwriting>
      </StitchedPaper>
    </Springy>
  );
}

const missingNotes: Record<NeededKind, { readonly title: string; readonly advice: string }> = {
  top: { title: 'No tops yet', advice: 'Add one for better looks.' },
  bottom: { title: 'No bottoms yet', advice: 'Add pants or a skirt for better looks.' },
  shoes: { title: 'No shoes yet', advice: 'Add a pair for better looks.' },
};

/** Suggests what to add. The person can go on without it. */
function MissingNote({ kind }: { readonly kind: NeededKind }) {
  const { title, advice } = missingNotes[kind];
  return (
    <View role="status">
      <StitchedPaper tape style={styles.note}>
        <Heading level="2" maxFontSizeMultiplier={MAX_SCRIPT_SCALE}>
          {title}
        </Heading>
        <Text style={styles.advice}>{advice}</Text>
      </StitchedPaper>
    </View>
  );
}

const styles = StyleSheet.create({
  // The size of a print in the approved drawing.
  tile: {
    aspectRatio: 107 / 150,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 36,
    paddingBottom: 20,
    paddingHorizontal: 4,
  },
  note: { paddingHorizontal: 22, transform: [{ rotate: '1.5deg' }] },
  advice: { marginTop: 4, fontSize: 15, lineHeight: 20, fontWeight: 500 },
});
