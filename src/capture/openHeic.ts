/** Gives the picture back as it is: iOS opens HEIC itself. */
export async function openHeic(temporary: string, _longestSide: number): Promise<string> {
  return temporary;
}
