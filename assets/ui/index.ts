import type { ImageSourcePropType, Insets } from 'react-native';

import type { Scheme } from '../../src/brand/brand';

export interface Artwork {
  readonly source: ImageSourcePropType;
  /**
   * In points, the size to draw it at. Always give a picture its size, because most files don't
   * state their density in their name. Drawn shapes and the lettering have 3 pixels to the point.
   * The wash and sketch have 2, which is all the approved artwork has.
   */
  readonly width: number;
  readonly height: number;
  /** A white shape, to be given a color from the theme. */
  readonly tinted: boolean;
}

/**
 * A picture that may be drawn at other sizes. Only what lies between its fixed edges stretches:
 * `capInsets` on iOS, `mask-border` (`-webkit-mask-box-image`) on web, where React Native's Image
 * ignores `capInsets`. On web, give the slice as a share of `width` and `height`: a plain number counts
 * the file's pixels. Don't draw it smaller than its fixed edges. On web a tilted one shows seams
 * between its parts, unless the tilted element has `willChange: 'transform'`.
 */
export interface StretchyArtwork extends Artwork {
  /** How far in from each side it keeps its shape, in points. */
  readonly fixedEdges: Readonly<Required<Insets>>;
}

/** Soft washes behind the top of every screen, fading out at the bottom. */
export const wash = {
  light: { source: require('./wash-light.webp'), width: 393, height: 520, tinted: false },
  dark: { source: require('./wash-dark.webp'), width: 393, height: 520, tinted: false },
} satisfies Record<Scheme, Artwork>;

/**
 * Paper grain that covers the whole ground, repeated in both directions. A repeated picture is drawn
 * at its own size, so this one has a true single-density file, for web, and an "@2x" one, for iOS.
 * They are PNGs because iOS ignores the "@2x" of a WebP, and would repeat it too small.
 */
export const grain = {
  light: { source: require('./grain-light.png'), width: 200, height: 200, tinted: false },
  dark: { source: require('./grain-dark.png'), width: 200, height: 200, tinted: false },
} satisfies Record<Scheme, Artwork>;

/** The woman in sunglasses. The approved screens fade her out from about 67% of the height down. */
export const sketch: Artwork = {
  source: require('./sketch.webp'),
  width: 335,
  height: 627,
  tinted: false,
};

/** "My Lookbook", in wine for light and blush for dark. */
export const lettering = {
  light: { source: require('./lettering-light.png'), width: 218, height: 127, tinted: false },
  dark: { source: require('./lettering-dark.png'), width: 218, height: 127, tinted: false },
} satisfies Record<Scheme, Artwork>;

/** The stroke behind the main button. */
export const brush: StretchyArtwork = {
  source: require('./brush.png'),
  width: 361,
  height: 68,
  tinted: true,
  fixedEdges: { top: 20, left: 40, bottom: 20, right: 40 },
};

/** The dab behind the back arrow and other small icons. */
export const backBrush: Artwork = {
  source: require('./brush-back.png'),
  width: 50,
  height: 48,
  tinted: true,
};

/**
 * Torn paper, without its stitching: dashes would smear when the paper stretches, so draw them over
 * it with react-native-svg. Use `paperSmall` for a tile in a grid and `paper` for a card.
 */
export const paper: StretchyArtwork = {
  source: require('./paper.png'),
  width: 357,
  height: 160,
  tinted: true,
  fixedEdges: { top: 24, left: 24, bottom: 24, right: 24 },
};
export const paperSmall: StretchyArtwork = {
  source: require('./paper-small.png'),
  width: 107,
  height: 150,
  tinted: true,
  fixedEdges: { top: 24, left: 24, bottom: 24, right: 24 },
};

/** A photo that is still developing. A smaller print shows a part of it. */
export const developing: Artwork = {
  source: require('./developing.webp'),
  width: 227,
  height: 388,
  tinted: false,
};

/** Leopard tape, by length in points. Never stretch it: its spots would smear. */
export const tape = {
  44: { source: require('./tape-44.png'), width: 44, height: 24, tinted: false },
  60: { source: require('./tape-60.png'), width: 60, height: 24, tinted: false },
  76: { source: require('./tape-76.png'), width: 76, height: 24, tinted: false },
  92: { source: require('./tape-92.png'), width: 92, height: 24, tinted: false },
} satisfies Record<number, Artwork>;

/** A clothing tag's plate, pointed at the left. Its stitching isn't in it, as with `paper`. */
export const tag: StretchyArtwork = {
  source: require('./tag.png'),
  width: 122,
  height: 48,
  tinted: true,
  fixedEdges: { top: 18, left: 30, bottom: 18, right: 8 },
};

/** A part drawn over a tag, placed from the tag's top left corner. */
export interface TagPart extends Artwork {
  readonly left: number;
  readonly top: number;
}

/**
 * The leopard ring in the tag. Its middle is open: put a circle 6 wide, in the hole's color, behind
 * it.
 */
export const tagRing: TagPart = {
  source: require('./tag-ring.png'),
  width: 12,
  height: 12,
  left: 13,
  top: 18,
  tinted: false,
};

/** The loop of string through the ring, drawn over it. */
export const tagString: TagPart = {
  source: require('./tag-string.png'),
  width: 39,
  height: 21,
  left: -18,
  top: 11,
  tinted: true,
};
