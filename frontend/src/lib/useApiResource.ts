'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiClient, apiError } from './api';

type Resource<T> = { path: string; status: 'loading' } |
  { path: string; status: 'error'; error: string } |
  { path: string; status: 'ready'; data: T };

export function useApiResource<T>(path: string) {
  const [resource, setResource] = useState<Resource<T>>({ path, status: 'loading' });
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => {
    setResource({ path, status: 'loading' });
    setRevision((value) => value + 1);
  }, [path]);

  useEffect(() => {
    const controller = new AbortController();
    apiClient.get<T>(path, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setResource({ path, status: 'ready', data });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setResource({ path, status: 'error', error: apiError(error, 'We couldn’t load this page. Please try again.') });
      }
    });
    return () => controller.abort();
  }, [path, revision]);

  const state: Resource<T> = resource.path === path ? resource : { path, status: 'loading' };
  return { ...state, retry };
}
