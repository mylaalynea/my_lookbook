/** Lets the browser drop the picture or video behind an object URL. */
export function discard(uri: string): void {
  URL.revokeObjectURL(uri);
}
