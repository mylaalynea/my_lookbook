import { Heading, Text } from '@reactive/silk-native';
import type { ReactElement, ReactNode } from 'react';
import { Image, type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { backBrush, grain, wash } from '../../assets/ui';
import { useScheme } from '../theme/useScheme';
import { Icon } from './Icon';
import { Art } from './parts/Art';
import { MAX_SCRIPT_SCALE } from './parts/Handwriting';
import { useBrandColor } from './parts/useBrandColor';
import { Springy } from './Springy';

interface ScreenProps {
  /** Words, or a `Wordmark`. */
  readonly title?: string | ReactElement;
  /** One or two sentences under the title. */
  readonly intro?: string;
  readonly onBack?: () => void;
  /** Stays at the bottom while the rest scrolls: the screen's `BrushButton`. */
  readonly footer?: ReactNode;
  /** Starts 18 in from each side, as cards do; text and grids of prints go 8 further in. */
  readonly children: ReactNode;
}

/** A whole screen: the wash and paper grain, the safe areas, and scrolling when it is too tall. */
export function Screen({ title, intro, onBack, footer, children }: ScreenProps) {
  const scheme = useScheme();
  const color = useBrandColor();
  const insets = useSafeAreaInsets();
  // The drawings leave this much for the status bar, which the web lacks.
  const top = Math.max(insets.top, 56);
  // Below the content. Only without a footer must it clear the home indicator itself.
  const bottom = footer ? 16 : Math.max(insets.bottom, 16);
  const { onScroll, onLayout, onContentSizeChange, washStyle, fadeStyle } = useScrollEffects();
  return (
    <View style={[styles.screen, { backgroundColor: color('ground') }]}>
      <Image source={grain[scheme].source} resizeMode="repeat" style={styles.grain} aria-hidden />
      <Animated.View style={[styles.wash, washStyle]} aria-hidden>
        <Art
          art={wash[scheme]}
          style={[
            styles.washPicture,
            { top: washReach({ title, intro, onBack }) - wash.light.height },
          ]}
        />
      </Animated.View>
      <View style={styles.page}>
        <Animated.ScrollView
          onScroll={onScroll}
          onLayout={onLayout}
          onContentSizeChange={onContentSizeChange}
          scrollEventThrottle={16}
          alwaysBounceVertical={false}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.column,
            styles.content,
            { paddingTop: top, paddingBottom: bottom + UNDER_FOOTER },
          ]}
        >
          {onBack && <BackArrow top={top} onPress={onBack} />}
          {typeof title === 'string' && (
            <Heading
              level="1"
              maxFontSizeMultiplier={MAX_SCRIPT_SCALE}
              style={[styles.title, { color: color('headline') }, onBack && styles.titleBesideBack]}
            >
              {title}
            </Heading>
          )}
          {typeof title === 'object' && (
            <View accessible accessibilityRole="header" aria-level={1} style={styles.wordmark}>
              {title}
            </View>
          )}
          {intro && <Text style={[styles.intro, { color: color('headline') }]}>{intro}</Text>}
          <View style={[styles.children, title !== undefined && styles.belowTitle]}>
            {children}
          </View>
        </Animated.ScrollView>
        {footer && (
          <Animated.View
            style={[
              styles.fade,
              {
                backgroundImage: `linear-gradient(${color('ground')}00, ${color('ground')} ${FADED_AT})`,
              },
              fadeStyle,
            ]}
          />
        )}
      </View>
      {footer && (
        <View
          style={[styles.column, styles.footer, { paddingBottom: Math.max(insets.bottom, 30) }]}
        >
          {footer}
        </View>
      )}
    </View>
  );
}

/** A brush dab with an arrow, beside the title. */
function BackArrow({ top, onPress }: { readonly top: number; readonly onPress: () => void }) {
  const color = useBrandColor();
  return (
    <Springy accessibilityLabel="Back" onPress={onPress} style={[styles.back, { top }]}>
      <Art art={backBrush} tint={color('brush')} />
      <View style={styles.backIcon}>
        <Icon name="back" color="onBrush" />
      </View>
    </Springy>
  );
}

const FADE_HEIGHT = 91;

/**
 * How far the page goes on under the footer. The footer starts 16 below the last card, whose shadow
 * falls 26. The page's padding grows as much, so nothing moves and no page starts to scroll.
 */
const UNDER_FOOTER = 12;

/** Where the fade is complete: at the footer's top. It stays solid from there on. */
const FADED_AT = `${(100 * FADE_HEIGHT) / (FADE_HEIGHT + UNDER_FOOTER)}%`;

/**
 * Moves the wash with the page, and fades the page out above the footer while there is more below.
 * Both follow the finger on the UI thread.
 */
function useScrollEffects() {
  const offset = useSharedValue(0);
  const pageHeight = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  return {
    onScroll: useAnimatedScrollHandler((event) => offset.set(event.contentOffset.y)),
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => pageHeight.set(nativeEvent.layout.height),
    onContentSizeChange: (_width: number, height: number) => contentHeight.set(height),
    washStyle: useAnimatedStyle(() => ({
      // Not when pulled down past the top: that would bare the ground above it.
      transform: [{ translateY: Math.min(0, -offset.get()) }],
    })),
    fadeStyle: useAnimatedStyle(() => {
      const below = contentHeight.get() - pageHeight.get() - offset.get();
      return { opacity: Math.min(1, Math.max(0, below / FADE_HEIGHT)) };
    }),
  };
}

/** How far down the wash reaches in the approved drawings, by what is at the top of the screen. */
function washReach({ title, intro, onBack }: Pick<ScreenProps, 'title' | 'intro' | 'onBack'>) {
  if (title === undefined) return wash.light.height;
  if (typeof title === 'object') return onBack ? 410 : 460;
  return intro ? 410 : 360;
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden' },
  // Its own size would come from its file.
  grain: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  wash: { position: 'absolute', top: 0, left: 0, right: 0 },
  washPicture: { position: 'absolute', left: 0, width: '100%', height: wash.light.height },
  page: { flex: 1, marginBottom: -UNDER_FOOTER },
  // Wider than any iPhone: only keeps a desktop window from stretching the screen.
  column: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  content: { flexGrow: 1 },
  back: {
    position: 'absolute',
    left: 14,
    width: backBrush.width,
    height: backBrush.height,
    zIndex: 1,
  },
  backIcon: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  title: { paddingHorizontal: 26 },
  titleBesideBack: { paddingLeft: 74, paddingRight: 8 },
  // The lettering's file has a margin of its own.
  wordmark: { alignItems: 'center', marginTop: -12 },
  intro: {
    marginTop: 8,
    marginBottom: 12,
    paddingHorizontal: 26,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 500,
  },
  children: { flexGrow: 1, paddingHorizontal: 18 },
  belowTitle: { paddingTop: 18 },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: FADE_HEIGHT + UNDER_FOOTER,
    pointerEvents: 'none',
  },
  footer: { paddingHorizontal: 16 },
});
