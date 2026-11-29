import { File } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Reads a local file's byte size. On web the prepared image is a `data:`/`blob:`
 * URI, so we fetch it; on native we stat the `file://` URI via expo-file-system.
 */
export async function readFileSize(uri: string): Promise<number> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    const blob = await response.blob();
    return blob.size;
  }
  try {
    return new File(uri).info().size ?? 0;
  } catch {
    return 0;
  }
}

/**
 * Best-effort removal of the temporary prepared file. Web `data:`/`blob:` URIs
 * are garbage-collected and never need deleting; native `file://` temp files
 * are removed here (and on cancel/unmount).
 */
export function deleteTempFile(uri: string | undefined): void {
  if (!uri) return;
  if (Platform.OS === 'web') return;
  if (!uri.startsWith('file://')) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Best-effort cleanup — never surface a cleanup failure.
  }
}
