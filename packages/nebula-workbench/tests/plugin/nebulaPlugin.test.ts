import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { nebulaPlugin } from '../../plugin/nebulaPlugin';
import type { NebulaPluginOptions } from '../../@types/plugin/NebulaPluginOptions';

const LOOK = JSON.stringify({ exposure: 1, emissionScale: 1, extinctionScale: 1 });
const RECIPE = readFileSync('data/nebulae/pillars-of-creation/recipe.json', 'utf8');

let root: string;
let server: Server;
let port: number;

async function serve(bake?: NebulaPluginOptions['bake']): Promise<void> {
  const plugin = nebulaPlugin({ recipeRoot: join(root, 'data'), cacheRoot: root, bake });
  let middleware!: (req: unknown, res: unknown, next: () => void) => void;
  const fake = { middlewares: { use: (fn: typeof middleware) => (middleware = fn) } };
  (plugin.configureServer as (server: unknown) => void)(fake);
  server = createServer((req, res) => middleware(req, res, () => res.end()));
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  port = (server.address() as { port: number }).port;
}

// `node:http` sends the path as written, where `fetch` would fold `..` away.
function call(
  method: string,
  path: string,
  body?: string,
  headers: Record<string, string> = {},
): Promise<{ status: number; text: string }> {
  return new Promise((done, fail) => {
    const req = request(
      {
        port,
        method,
        path,
        headers: { 'Content-Type': 'application/json', ...headers },
      },
      (res) => {
        let text = '';
        res.on('data', (chunk) => (text += chunk));
        res.on('end', () => done({ status: res.statusCode!, text }));
      },
    );
    req.on('error', fail);
    req.end(body);
  });
}

const lookFile = () => readFileSync(join(root, 'data', 'eagle', 'look.json'), 'utf8');

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'nebula-plugin-'));
  mkdirSync(join(root, 'data', 'eagle'), { recursive: true });
  mkdirSync(join(root, 'x'));
  writeFileSync(join(root, 'data', 'eagle', 'look.json'), LOOK);
  writeFileSync(join(root, 'x', 'look.json'), LOOK);
});

afterEach(() => {
  server.close();
  rmSync(root, { recursive: true, force: true });
});

describe('nebulaPlugin', () => {
  it('refuses an id that is not a recipe folder', async () => {
    await serve();
    for (const id of ['../x', '..%2Fx', 'unknown']) {
      expect((await call('GET', `/api/nebula/${id}/look`)).status).toBe(404);
    }
  });

  it('refuses a write from another origin', async () => {
    await serve();
    const other = JSON.stringify({ exposure: 2, emissionScale: 1, extinctionScale: 1 });
    const answer = await call('PUT', '/api/nebula/eagle/look', other, {
      Origin: 'http://example.com',
    });
    expect(answer.status).toBe(403);
    expect(lookFile()).toBe(LOOK);
  });

  it('a bad recipe leaves the file alone', async () => {
    await serve();
    const file = join(root, 'data', 'eagle', 'recipe.json');
    writeFileSync(file, RECIPE);
    const bad = JSON.stringify({ ...JSON.parse(RECIPE), zRangePc: [2, -2] });
    const answer = await call('PUT', '/api/nebula/eagle/recipe', bad);
    expect(answer.status).toBe(400);
    expect(answer.text).toContain('zRangePc');
    expect(readFileSync(file, 'utf8')).toBe(RECIPE);
  });

  it('a saved look reads back', async () => {
    await serve();
    const look = { exposure: 2, emissionScale: 1.5, extinctionScale: 0.5 };
    expect((await call('PUT', '/api/nebula/eagle/look', JSON.stringify(look))).status).toBe(200);
    expect(JSON.parse((await call('GET', '/api/nebula/eagle/look')).text)).toEqual(look);
  });

  it('saving an unchanged recipe leaves the bytes as they are', async () => {
    await serve();
    const file = join(root, 'data', 'eagle', 'recipe.json');
    writeFileSync(file, RECIPE);
    const unchanged = (await call('GET', '/api/nebula/eagle/recipe')).text;
    expect((await call('PUT', '/api/nebula/eagle/recipe', unchanged)).status).toBe(200);
    expect(readFileSync(file, 'utf8')).toBe(RECIPE);
  });

  it('a draft with no bake.json is no draft', async () => {
    await serve();
    mkdirSync(join(root, 'eagle', 'draft'), { recursive: true });
    writeFileSync(join(root, 'eagle', 'draft', 'sidecar.json'), '{}');
    const listed = async () => JSON.parse((await call('GET', '/api/nebula')).text);

    expect(await listed()).toContainEqual({ id: 'eagle', hasDraft: false });
    expect((await call('GET', '/api/nebula/eagle/draft/sidecar.json')).status).toBe(404);

    writeFileSync(join(root, 'eagle', 'draft', 'bake.json'), '{}');
    expect(await listed()).toContainEqual({ id: 'eagle', hasDraft: true });
    expect((await call('GET', '/api/nebula/eagle/draft/sidecar.json')).status).toBe(200);
  });

  it('runs one bake at a time, and stops it when its request closes', async () => {
    let started!: (signal: AbortSignal) => void;
    const running = new Promise<AbortSignal>((done) => (started = done));
    await serve(
      ({ signal }) =>
        new Promise((_, fail) => {
          started(signal);
          signal.addEventListener('abort', () => fail(new Error('stopped')));
        }),
    );
    const first = request({
      port,
      method: 'POST',
      path: '/api/nebula/eagle/bake',
      headers: { 'Content-Type': 'application/json' },
    });
    first.on('error', () => {});
    first.end(RECIPE);
    const signal = await running;

    expect((await call('POST', '/api/nebula/eagle/bake', RECIPE)).status).toBe(409);

    const stopped = new Promise((done) => signal.addEventListener('abort', done));
    first.destroy();
    await stopped;
  });
});
