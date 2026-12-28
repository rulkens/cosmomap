import { describe, expect, it, vi } from 'vitest';
import { useFetchMock } from '../../../setup/fetchMock';

vi.mock(
  '../../../../packages/shared/src/services/loading/fetchWithProgress',
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    dataUrl: (path: string) => `/data/${path}`,
  }),
);

import { HttpError } from '../../../../packages/shared/src/services/loading/fetchWithProgress';
import { fetchVolumePyramidSidecar } from '../../../../src/services/loading/volume/fetchVolumePyramidSidecar';

const signal = new AbortController().signal;

describe('fetchVolumePyramidSidecar', () => {
  const fetch = useFetchMock();

  it('refuses a sidecar without a rotation, naming the file', async () => {
    fetch.mock.mockResolvedValue(new Response(JSON.stringify({ frame: 'galactic' })));
    await expect(fetchVolumePyramidSidecar('tiny', signal)).rejects.toThrow(
      /\/data\/volume-pyramid\/v2\/tiny\.json.*rotation/,
    );
  });

  it('a 404 sidecar throws HttpError', async () => {
    fetch.mock.mockResolvedValue(new Response('', { status: 404 }));
    await expect(fetchVolumePyramidSidecar('tiny', signal)).rejects.toBeInstanceOf(HttpError);
  });
});
