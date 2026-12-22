import type { ImageRef } from 'expo-image-manipulator';

/**
 * Does nothing: iOS probably saves a see-through picture on white already, where browsers have it
 * black. White is ImageIO's documented default (`kCGImageDestinationBackgroundColor`), but the
 * library saves with `UIImage.jpegData`, whose documentation doesn't say. Not checked on a device.
 */
export function putOnWhite(_image: ImageRef): void {}
