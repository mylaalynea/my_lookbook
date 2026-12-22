import { Heading, Text } from '@reactive/silk-native';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { goBack } from '../navigation/goBack';
import { usePerson } from '../person/person';
import { StoredPhoto } from '../photos/StoredPhoto';
import { BrushButton } from '../ui/BrushButton';
import { Print } from '../ui/Print';
import { Screen } from '../ui/Screen';
import { StitchedPaper } from '../ui/StitchedPaper';
import { Tag } from '../ui/Tag';
import { AddClothesSheet } from './AddClothesSheet';
import { useAdding } from './adding';
import { AddingStatus } from './AddingStatus';
import { useCloset } from './garment';
import { GarmentDialog } from './GarmentDialog';
import { GarmentGrid } from './GarmentGrid';

/** Everything looks are made from: the person and their clothes. */
export function ClosetScreen() {
  const garments = useCloset();
  const { left } = useAdding();
  const [sheetOpen, setSheetOpen] = useState(false);
  // The last one tapped stays when its dialog closes, to be seen while that fades out.
  const [garmentId, setGarmentId] = useState<string | null>(null);
  const [garmentOpen, setGarmentOpen] = useState(false);
  return (
    <>
      <Screen
        title="My closet"
        onBack={goBack}
        footer={
          <>
            <AddingStatus />
            <BrushButton label="Add clothes" onPress={() => setSheetOpen(true)} />
          </>
        }
      >
        <You />
        <Heading level="2" size="lg" style={styles.clothesHeading}>
          Your clothes
        </Heading>
        <GarmentGrid
          garments={garments}
          developing={left}
          onSelect={(id) => {
            setGarmentId(id);
            setGarmentOpen(true);
          }}
        />
      </Screen>
      <AddClothesSheet open={sheetOpen} onOpenChange={setSheetOpen} />
      {garmentId !== null && (
        <GarmentDialog garmentId={garmentId} open={garmentOpen} onOpenChange={setGarmentOpen} />
      )}
    </>
  );
}

/** The person as looks show them, and the way to film a new video. */
function You() {
  const still = usePerson()?.stillIds[0];
  return (
    <StitchedPaper style={styles.you}>
      <View style={styles.youPrint}>
        <Print size="small" tape tilt={-4}>
          {still && <StoredPhoto id={still} accessibilityLabel="You" />}
        </Print>
      </View>
      <View style={styles.youWords}>
        <Heading level="2" size="lg">
          You
        </Heading>
        <Text tone="secondary" style={styles.youNote}>
          In every look
        </Text>
      </View>
      <Tag
        label="Change"
        accessibilityLabel="Change your video"
        onPress={() => router.push('/film')}
      />
    </StitchedPaper>
  );
}

const styles = StyleSheet.create({
  you: {
    minHeight: 118,
    // The print hangs over the paper's edges on the left.
    paddingLeft: 112,
    paddingRight: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  youPrint: { position: 'absolute', left: 16, top: -8, width: 82 },
  youWords: { flexShrink: 1 },
  youNote: { marginTop: 4, fontSize: 15, lineHeight: 20 },
  clothesHeading: { marginLeft: 8, marginVertical: 8 },
});
