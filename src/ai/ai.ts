/** Which AI the app uses. To swap one, add `src/ai/<provider>/` and change its line here. */
import type { ChooseOutfits, DescribeGarment, RenderLook } from './contract';
import * as placeholder from './placeholder';

export const describeGarment: DescribeGarment = placeholder.describeGarment;
export const chooseOutfits: ChooseOutfits = placeholder.chooseOutfits;
export const renderLook: RenderLook = placeholder.renderLook;
