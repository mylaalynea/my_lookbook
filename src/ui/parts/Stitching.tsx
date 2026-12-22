import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Stitches {
  /** The line, as an SVG path, for a shape of this size. */
  readonly path: (shape: Size) => string;
  readonly color: string;
  readonly width: number;
  readonly dashes: readonly [stitch: number, gap: number];
}

/**
 * A line of stitches over the shape it is in. Drawn, not part of the shape's picture, because
 * dashes would smear when the picture stretches; so it appears once the shape has been measured.
 */
export function Stitching({ path, color, width, dashes }: Stitches) {
  const [shape, setShape] = useState<Size>();
  const measure = ({ nativeEvent }: LayoutChangeEvent) => setShape(nativeEvent.layout);
  return (
    <View style={StyleSheet.absoluteFill} onLayout={measure}>
      {shape && (
        <Svg width={shape.width} height={shape.height}>
          <Path
            d={path(shape)}
            fill="none"
            stroke={color}
            strokeWidth={width}
            strokeDasharray={[...dashes]}
          />
        </Svg>
      )}
    </View>
  );
}
