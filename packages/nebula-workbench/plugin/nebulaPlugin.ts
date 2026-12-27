/**
 * `/api/nebula`: the workbench's files on disk. It reads and writes a nebula's committed recipe
 * and look, runs the draft bake and serves what it wrote. Paths are cwd-relative like the bake
 * CLI's, so the workbench runs from the repo root. Only this machine's own page may write.
 */
import { createReadStream, existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join } from 'node:path';

import type { Plugin } from 'vite';

import { parseNebulaLook } from '../../../tools/nebulae/parseNebulaLook';
import { parseNebulaRecipe } from '../../../tools/nebulae/parseNebulaRecipe';
import { formatNebulaJson } from '../../../tools/nebulae/utils/formatNebulaJson';
import { readJsonBody } from '../../../tools/utils/http/readJsonBody';
import { sendJson } from '../../../tools/utils/http/sendJson';
import { rawDataPath } from '../../../tools/utils/io/rawDataRegistry';
import { writeJsonAtomic } from '../../../tools/utils/io/writeJsonAtomic';
import { writeTextAtomic } from '../../../tools/utils/io/writeTextAtomic';
import type { NebulaBakeMessage } from '../@types/plugin/NebulaBakeMessage';
import type { NebulaListing } from '../@types/plugin/NebulaListing';
import type { NebulaPluginOptions } from '../@types/plugin/NebulaPluginOptions';
import { runDraftBake } from './runDraftBake';

const PREFIX = '/api/nebula';
// Ids and files become path segments, so both are closed sets of characters or names.
const ROUTE_RE =
  /^\/api\/nebula\/([\w-]+)\/(recipe|look|bake|(?:draft|cache)\/(?:starless\.png|front\.png|bake\.json|sidecar\.json|L2\.bin|L3\.bin))$/;
const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.png': 'image/png',
  '.json': 'application/json',
  '.bin': 'application/octet-stream',
};
const PARSERS = { recipe: parseNebulaRecipe, look: parseNebulaLook };
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/** Why a write or a bake is refused, or null. */
function refusal(req: IncomingMessage): string | null {
  const { host = '', origin } = req.headers;
  if (!LOOPBACK.has(req.socket.remoteAddress ?? '') || !LOCAL_HOST.test(host)) {
    return 'only this machine may write';
  }
  if (origin !== undefined && origin !== `http://${host}` && origin !== `https://${host}`) {
    return 'only this page may write';
  }
  // A cross-site form cannot send this type without a preflight.
  if (!req.headers['content-type']?.startsWith('application/json')) {
    return 'send application/json';
  }
  return null;
}

export function nebulaPlugin(options: NebulaPluginOptions = {}): Plugin {
  const {
    recipeRoot = 'data/nebulae',
    cacheRoot = rawDataPath('nebula.cache-dir'),
    bake = runDraftBake,
  } = options;
  let baking = false;

  const nebulaIds = async (): Promise<string[]> =>
    (await readdir(recipeRoot, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);

  // The bake deletes bake.json first and writes it last, so a stopped one leaves files behind it.
  const hasDraft = (id: string): boolean =>
    ['bake.json', 'sidecar.json'].every((name) => existsSync(join(cacheRoot, id, 'draft', name)));

  async function runBake(id: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
    const stop = new AbortController();
    res.on('close', () => stop.abort());
    const draft = join(cacheRoot, id, 'draft');
    try {
      const recipe = parseNebulaRecipe(await readJsonBody(req));
      await writeJsonAtomic(join(draft, 'recipe.json'), () => recipe);
    } catch (error) {
      sendJson(res, 400, { error: (error as Error).message });
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
    const send = (message: NebulaBakeMessage) => res.write(`${JSON.stringify(message)}\n`);
    try {
      await bake({ id, signal: stop.signal, onLine: (line) => send({ line }) });
      const { fitError } = JSON.parse(await readFile(join(draft, 'bake.json'), 'utf8'));
      send({ done: true, fitError });
    } catch (error) {
      send({ error: (error as Error).message });
    }
    res.end();
  }

  async function handle(req: IncomingMessage, res: ServerResponse, path: string): Promise<void> {
    const method = req.method ?? 'GET';
    if (path === PREFIX && method === 'GET') {
      const listing: NebulaListing[] = (await nebulaIds()).map((id) => ({
        id,
        hasDraft: hasDraft(id),
      }));
      sendJson(res, 200, listing);
      return;
    }
    const [, id, what] = ROUTE_RE.exec(path) ?? [];
    if (id === undefined || what === undefined || !(await nebulaIds()).includes(id)) {
      sendJson(res, 404, { error: 'no such nebula or file' });
      return;
    }
    const isFile = what.includes('/');
    const writes = what === 'bake' ? method === 'POST' : !isFile && method === 'PUT';
    if (!writes && (method !== 'GET' || what === 'bake')) {
      sendJson(res, 405, { error: `${method} not allowed` });
      return;
    }
    const refused = writes ? refusal(req) : null;
    if (refused !== null) {
      sendJson(res, 403, { error: refused });
      return;
    }

    if (what === 'bake') {
      if (baking) {
        sendJson(res, 409, { error: 'a bake is running' });
        return;
      }
      baking = true;
      try {
        await runBake(id, req, res);
      } finally {
        baking = false;
      }
    } else if (isFile) {
      const [kind, name] = what.split('/') as [string, string];
      const file = join(cacheRoot, id, kind === 'draft' ? 'draft' : '', name);
      if (!existsSync(file) || (kind === 'draft' && !hasDraft(id))) {
        sendJson(res, 404, { error: 'not baked' });
        return;
      }
      res.writeHead(200, { 'Content-Type': CONTENT_TYPES[extname(file)] });
      createReadStream(file).pipe(res);
    } else {
      const file = join(recipeRoot, id, `${what}.json`);
      if (!writes) {
        sendJson(res, 200, JSON.parse(await readFile(file, 'utf8')));
        return;
      }
      let body: unknown;
      try {
        body = PARSERS[what as keyof typeof PARSERS](await readJsonBody(req));
      } catch (error) {
        sendJson(res, 400, { error: (error as Error).message });
        return;
      }
      await writeTextAtomic(file, await formatNebulaJson(body));
      sendJson(res, 200, body);
    }
  }

  return {
    name: 'nebula-workbench-files',
    configureServer(server) {
      // Connect wants a void handler; the async body is fired, not awaited.
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0]!;
        if (path !== PREFIX && !path.startsWith(`${PREFIX}/`)) {
          next();
          return;
        }
        handle(req, res, path).catch((error: Error) => {
          sendJson(res, 500, { error: error.message });
        });
      });
    },
  };
}
