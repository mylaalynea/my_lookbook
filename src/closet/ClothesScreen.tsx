import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { BrushButton } from '../ui/BrushButton';
import { Icon } from '../ui/Icon';
import { Handwriting } from '../ui/parts/Handwriting';
import { useBrandColor } from '../ui/parts/useBrandColor';
import { Screen } from '../ui/Screen';
import { Springy } from '../ui/Springy';
import { StitchedPaper } from '../ui/StitchedPaper';
import { AddClothesSheet } from './AddClothesSheet';
import { useCloset } from './garment';
import { GarmentGrid } from './GarmentGrid';

/** The second step of setup. My closet is where clothes are added later. */
export function ClothesScreen() {
  const garments = useCloset();
  const [sheetOpen, setSheetOpen] = useState(false);
  return (
    <>
      <Screen
        title="Now, your clothes"
        intro="Take photos of clothes you own. You can add more later in My closet."
        onBack={() => router.push('/film')}
        footer={
          <BrushButton
            label="That’s my closet"
            disabled={garments.length === 0}
            onPress={() => router.replace('/')}
          />
        }
      >
        <GarmentGrid garments={garments} taped>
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
});
