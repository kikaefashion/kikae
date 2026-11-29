import { useCallback, useEffect, useRef, useState } from 'react';

import { deleteTempFile } from './file';
import { isImageSearchError, type ImageSearchErrorKind } from './errors';
import { releaseLock, tryAcquireLock } from './lock';
import { pickImage, type PickSource } from './picker';
import { prepareImage, type PreparedImage } from './prepare';
import type { ImageSearchProduct } from './schema';
import { uploadImage } from './upload';

export type ImageSearchStatus =
  | 'idle'
  | 'picking'
  | 'preparing'
  | 'uploading'
  | 'success'
  | 'no-results'
  | 'error';

/** Shown once per app session, before the first upload. */
let privacyNoticeShown = false;

export interface ImageSearch {
  status: ImageSearchStatus;
  errorKind: ImageSearchErrorKind | undefined;
  results: ImageSearchProduct[];
  previewUri: string | undefined;
  noticeVisible: boolean;
  /** True once any image-search state (pick/prepare/upload/results) is active. */
  active: boolean;
  pick: (source: PickSource) => void;
  cancel: () => void;
  clear: () => void;
  retry: () => void;
  dismissNotice: () => void;
}

/**
 * In-memory orchestration for photo search. State never touches the URL; the
 * prepared image is kept only while active and its temp file is removed on
 * clear/cancel/unmount. The synchronous in-flight lock means a double tap
 * sends one upload; cancel aborts the request; leaving the screen aborts too.
 */
export function useImageSearch(): ImageSearch {
  const [status, setStatus] = useState<ImageSearchStatus>('idle');
  const [errorKind, setErrorKind] = useState<ImageSearchErrorKind>();
  const [results, setResults] = useState<ImageSearchProduct[]>([]);
  const [previewUri, setPreviewUri] = useState<string>();
  const [noticeVisible, setNoticeVisible] = useState(false);

  // The current session's abort controller doubles as a "still current" marker:
  // nulling it cancels and supersedes any in-flight work.
  const controllerRef = useRef<AbortController | null>(null);
  const preparedRef = useRef<PreparedImage | null>(null);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    const prepared = preparedRef.current;
    preparedRef.current = null;
    deleteTempFile(prepared?.uri);
    setStatus('idle');
    setErrorKind(undefined);
    setResults([]);
    setPreviewUri(undefined);
    setNoticeVisible(false);
  }, []);

  const upload = useCallback(
    async (prepared: PreparedImage, controller: AbortController) => {
      if (!privacyNoticeShown) {
        privacyNoticeShown = true;
        setNoticeVisible(true);
      }
      try {
        const data = await uploadImage(prepared, controller.signal);
        if (controllerRef.current !== controller) return;
        setResults(data.products);
        setStatus('success');
      } catch (error) {
        if (controllerRef.current !== controller) return;
        if (isImageSearchError(error)) {
          setErrorKind(error.kind);
          setStatus(error.kind === 'no-results' ? 'no-results' : 'error');
        } else {
          setErrorKind('server');
          setStatus('error');
        }
      }
    },
    [],
  );

  const pick = useCallback(
    async (source: PickSource) => {
      if (!tryAcquireLock()) return;
      const controller = new AbortController();
      controllerRef.current = controller;
      try {
        setStatus('picking');
        const picked = await pickImage(source);
        if (controllerRef.current !== controller) return;
        if (picked.status === 'cancelled') {
          reset();
          return;
        }
        if (picked.status === 'error') {
          setErrorKind(picked.error.kind);
          setStatus('error');
          return;
        }

        setStatus('preparing');
        const prepared = await prepareImage(picked.image);
        if (controllerRef.current !== controller) {
          deleteTempFile(prepared.uri);
          return;
        }
        preparedRef.current = prepared;
        setPreviewUri(prepared.uri);

        setStatus('uploading');
        await upload(prepared, controller);
      } catch (error) {
        if (controllerRef.current !== controller) return;
        if (isImageSearchError(error)) {
          setErrorKind(error.kind);
          setStatus(error.kind === 'no-results' ? 'no-results' : 'error');
        } else {
          setErrorKind('server');
          setStatus('error');
        }
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
        releaseLock();
      }
    },
    [reset, upload],
  );

  const cancel = useCallback(() => reset(), [reset]);
  const clear = useCallback(() => reset(), [reset]);

  const retry = useCallback(() => {
    const prepared = preparedRef.current;
    if (!prepared) return;
    if (!tryAcquireLock()) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    setStatus('uploading');
    void upload(prepared, controller).finally(() => {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
      releaseLock();
    });
  }, [upload]);

  const dismissNotice = useCallback(() => setNoticeVisible(false), []);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
      const prepared = preparedRef.current;
      preparedRef.current = null;
      deleteTempFile(prepared?.uri);
    };
  }, []);

  return {
    status,
    errorKind,
    results,
    previewUri,
    noticeVisible,
    active: status !== 'idle',
    pick,
    cancel,
    clear,
    retry,
    dismissNotice,
  };
}
