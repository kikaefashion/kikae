/**
 * Typed errors for the photo-search flow. Every failure the UI must react to
 * maps to one of these kinds; the hook and screens switch on `kind` — they
 * never parse exception text.
 */

export type ImageSearchErrorKind =
  | 'permission-denied'
  | 'too-large'
  | 'unsupported-type'
  | 'network'
  | 'server'
  | 'no-results';

const DEFAULT_MESSAGES: Record<ImageSearchErrorKind, string> = {
  'permission-denied': 'Camera or photo access is off. Enable it in Settings.',
  'too-large': 'That photo is larger than 15 MB. Pick a smaller one.',
  'unsupported-type': "That file isn't an image. Pick a photo.",
  network: "Couldn't reach Kikae. Check your connection and try again.",
  server: "Couldn't search that photo. Try again.",
  'no-results': 'No similar products found.',
};

export class ImageSearchError extends Error {
  readonly kind: ImageSearchErrorKind;

  constructor(kind: ImageSearchErrorKind, message?: string) {
    super(message ?? DEFAULT_MESSAGES[kind]);
    this.name = 'ImageSearchError';
    this.kind = kind;
  }
}

export function isImageSearchError(
  error: unknown,
): error is ImageSearchError {
  return error instanceof ImageSearchError;
}
