import { CameraType, launchCameraAsync, launchImageLibraryAsync } from 'expo-image-picker';

export type Picked<Asset> =
  { readonly canceled: true } | { readonly canceled: false; readonly assets: readonly Asset[] };

export interface PickedPhoto {
  readonly uri: string;
}

export function photoFromCamera(): Promise<Picked<PickedPhoto>> {
  return launchCameraAsync({ mediaTypes: ['images'], cameraType: CameraType.back });
}

export function photosFromLibrary(options: {
  readonly multiple: boolean;
}): Promise<Picked<PickedPhoto>> {
  return launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: options.multiple,
  });
}
