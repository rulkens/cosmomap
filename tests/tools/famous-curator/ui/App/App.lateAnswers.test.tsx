// @vitest-environment jsdom
/**
 * A server answer that arrives after another galaxy was picked must not reach the new session:
 * Commit would save it under the wrong galaxy.
 */
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../../../../../tools/famous-curator/ui/App/App';
import { ApiProvider } from '../../../../../tools/famous-curator/ui/apiContext';
import type { Api } from '../../../../../tools/famous-curator/ui/api';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

function fetched(tmpId: string, width: number) {
  return { tmpId, width, height: width, previewUrl: `/${tmpId}.webp`, mediaType: 'image/jpeg' };
}

function galaxy(id: string, curated: boolean) {
  return {
    id,
    names: [id.toUpperCase()],
    ra: 0,
    dec: 0,
    distanceMpc: 0,
    diameterKpc: 0,
    type: '',
    description: '',
    curated,
  };
}

function recipe(id: string) {
  return {
    recipe: {
      version: 1,
      id,
      crop: { x: 0, y: 0, width: 500, height: 500, rotationDeg: 0 },
      starnet: { stride: 256, upsample: false },
      alpha: { blackPoint: 8, whitePoint: 255, gamma: 0.7 },
      metadata: { sourceUrl: `https://${id}`, license: 'CC-BY', author: `author of ${id}` },
      processedAt: '2026-05-18T00:00:00Z',
    },
  };
}

function makeApi(curated: boolean, overrides: Partial<Api>): Api {
  return {
    getGalaxies: vi
      .fn()
      .mockResolvedValue({ galaxies: [galaxy('a', curated), galaxy('b', curated)] }),
    getRecipe: vi.fn(async (id: string) => recipe(id)),
    postFetchUrl: vi.fn(async (url: string) =>
      url === 'https://a' ? fetched('ta', 1000) : fetched('tb', 2000),
    ),
    postFetchBytes: vi.fn(),
    resolveMedia: vi.fn().mockResolvedValue(null),
    postProcess: vi.fn(),
    postAlphaOnly: vi.fn(),
    postExport: vi.fn().mockResolvedValue({ paths: {} }),
    postBuildFamous: vi.fn().mockResolvedValue({ ok: true }),
    ...overrides,
  } as Api;
}

async function renderApp(api: Api) {
  render(
    <ApiProvider value={api}>
      <App />
    </ApiProvider>,
  );
  await waitFor(() => expect(screen.getByText('A')).toBeInTheDocument());
}

async function fetchByHand(url: string) {
  fireEvent.change(screen.getByLabelText(/source url to fetch/i), { target: { value: url } });
  await act(async () => fireEvent.click(screen.getByRole('button', { name: /^fetch$/i })));
}

describe('App late answers', () => {
  it('a resume that answers after another galaxy was picked changes nothing', async () => {
    const late = deferred<ReturnType<typeof fetched>>();
    const api = makeApi(true, {
      postFetchUrl: vi.fn((url: string) =>
        url === 'https://a' ? late.promise : Promise.resolve(fetched('tb', 2000)),
      ),
    });
    await renderApp(api);

    fireEvent.click(screen.getByText('A'));
    await waitFor(() => expect(api.postFetchUrl).toHaveBeenCalledWith('https://a'));
    fireEvent.click(screen.getByText('B'));
    await waitFor(() => expect(screen.getByText(/of 2000 × 2000/)).toBeInTheDocument());
    await act(async () => late.resolve(fetched('ta', 1000)));

    expect(screen.getByText(/of 2000 × 2000/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^source url$/i)).toHaveValue('https://b');
    expect(screen.getByLabelText(/author/i)).toHaveValue('author of b');
    expect(screen.getByAltText('starless').getAttribute('src')).toContain('/curated/b/');
  });

  it('a late fetch leaves the newer fetch busy and its galaxy alone', async () => {
    const lateA = deferred<ReturnType<typeof fetched>>();
    const lateB = deferred<ReturnType<typeof fetched>>();
    const api = makeApi(false, {
      postFetchUrl: vi.fn((url: string) => (url === 'https://a' ? lateA.promise : lateB.promise)),
    });
    await renderApp(api);

    fireEvent.click(screen.getByText('A'));
    await fetchByHand('https://a');
    fireEvent.click(screen.getByText('B'));
    await fetchByHand('https://b');
    await waitFor(() => expect(api.postFetchUrl).toHaveBeenCalledWith('https://b'));
    await act(async () => lateA.resolve(fetched('ta', 1000)));

    expect(screen.queryByText(/of 1000 × 1000/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^source url$/i)).toHaveValue('');
    expect(screen.getByRole('button', { name: /^fetch$/i })).toBeDisabled();

    await act(async () => lateB.resolve(fetched('tb', 2000)));
    expect(screen.getByText(/of 2000 × 2000/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^fetch$/i })).not.toBeDisabled();
  });

  it('a commit finishes for its own galaxy without touching the next one', async () => {
    const late = deferred<{ starlessPreviewUrl: string; alphaPreviewUrl: string }>();
    const api = makeApi(false, { postProcess: vi.fn(() => late.promise) });
    await renderApp(api);

    fireEvent.click(screen.getByText('A'));
    await fetchByHand('https://a');
    for (const [field, value] of [
      [/^source url$/i, 'https://a'],
      [/license/i, 'CC-BY'],
      [/author/i, 'Alice'],
    ] as const) {
      fireEvent.change(screen.getByLabelText(field), { target: { value } });
    }
    fireEvent.click(screen.getByRole('button', { name: /^commit$/i }));
    fireEvent.click(screen.getByText('B'));
    await act(async () => late.resolve({ starlessPreviewUrl: '/s', alphaPreviewUrl: '/x' }));

    expect(api.postExport).toHaveBeenCalledWith(expect.objectContaining({ id: 'a', tmpId: 'ta' }));
    expect(screen.queryByAltText('starless')).not.toBeInTheDocument();
    expect(screen.getAllByLabelText('curated')).toHaveLength(1);
  });
});
