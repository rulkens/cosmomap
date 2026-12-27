/**
 * The thin command in front of `server.ts` (`npm run galaxy-renderer:bench -- <cmd>`). Prints
 * one line of JSON. Usage: tools/galaxy-renderer/README.md, "Bench".
 */
import { spawn } from 'node:child_process';
import { mkdirSync, openSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { argValue } from '../../utils/cli/argValue';
import { PROJECT_ROOT } from '../../utils/io/projectRoot';
import { benchDir } from './utils/benchDir';
import { compareShots } from './utils/compareShots';
import { BENCH_PORTS } from './utils/benchPorts';
import { probeBench } from './utils/probeBench';
import type { LiveBench } from '../@types/bench/LiveBench';

const START_TIMEOUT_MS = 180_000;

const argv = process.argv.slice(2);
const lockEnv = process.env.BENCH_GPU_LOCK;
const lock = lockEnv ? resolve(lockEnv) : undefined;

const isFree = (port: number): Promise<boolean> =>
  new Promise((done) => {
    const probe = createServer()
      .once('error', () => done(false))
      .once('listening', () => probe.close(() => done(true)));
    probe.listen(port, 'localhost');
  });

async function start(): Promise<object> {
  const wanted = argValue(argv, '--port');
  mkdirSync(benchDir(), { recursive: true });
  const begun = Date.now();
  for (const port of wanted ? [Number(wanted)] : BENCH_PORTS) {
    if (!(await isFree(port))) continue;
    const log = resolve(benchDir(), `${port}.log`);
    const out = openSync(log, 'w');
    const child = spawn(
      process.execPath,
      ['--import', 'tsx', resolve(import.meta.dirname, 'server.ts'), '--port', String(port)],
      { cwd: PROJECT_ROOT, detached: true, stdio: ['ignore', out, out] },
    );
    child.unref();
    while (child.exitCode === null && Date.now() - begun < START_TIMEOUT_MS) {
      const bench = await probeBench(port);
      if (bench?.ready && bench.pid === child.pid) {
        const url = `http://localhost:${port}`;
        return { ok: true, port, worktree: PROJECT_ROOT, url, ms: Date.now() - begun, log };
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    if (child.exitCode === null) child.kill();
    const tail = readFileSync(log, 'utf8').slice(-600);
    // Lost a race for the port to another starter: take the next.
    if (!tail.includes('already in use')) return { ok: false, error: tail, log };
  }
  return { ok: false, error: 'no free port in 5490-5499' };
}

const liveBenches = async (): Promise<LiveBench[]> =>
  (await Promise.all(BENCH_PORTS.map(probeBench))).filter((bench) => bench !== null);

/** `--port`, else the one live bench, and only when this checkout started it. */
async function target(): Promise<number> {
  const wanted = argValue(argv, '--port');
  if (wanted) return Number(wanted);
  const live = await liveBenches();
  if (live.length === 1 && live[0]!.worktree === PROJECT_ROOT) return live[0]!.port;
  const listed = live.map(({ port, worktree }) => `${port} (${worktree})`).join(', ');
  throw new Error(live.length ? `pass --port; live: ${listed}` : 'no bench: run `start`');
}

async function send(port: number, cmd: string, args: object): Promise<Record<string, unknown>> {
  const response = await fetch(`http://localhost:${port}/__bench/cmd`, {
    method: 'POST',
    headers: { 'x-bench': '1' },
    body: JSON.stringify({ cmd, args: { ...args, lock } }),
  });
  if (!response.ok)
    throw new Error(`bench on ${port}: ${response.status} ${await response.text()}`);
  return (await response.json()) as Record<string, unknown>;
}

/** Inline JSON, or a path to a .json file. */
function json(text: string | undefined): unknown {
  if (text === undefined) return undefined;
  return JSON.parse(text.trim().startsWith('{') ? text : readFileSync(text, 'utf8'));
}

/** Paths are resolved here: the server's cwd is the repo root, the caller's need not be. */
function path(text: string | undefined): string | undefined {
  return text === undefined ? undefined : resolve(text);
}

function parse(words: readonly string[]): { cmd: string; args: object } {
  const [cmd = 'status', first] = words;
  const flag = (name: string): string | undefined => argValue([...words], name);
  const common = {
    out: path(flag('--out')),
    size: flag('--size'),
    ref: path(flag('--ref')),
    presets: path(flag('--presets')),
    mode: flag('--mode'),
  };
  if (cmd === 'set') {
    const [tuning, render, galaxy] = ['--tuning', '--render', '--galaxy'].map((f) => json(flag(f)));
    const preset = path(flag('--preset'));
    return { cmd, args: { tuning, render, galaxy, preset, reset: words.includes('--reset') } };
  }
  if (cmd === 'map') {
    if (!first) throw new Error('map <file.f32> | map --reset');
    return { cmd, args: { path: first === '--reset' ? null : resolve(first) } };
  }
  if (cmd === 'sweep') {
    const kind = first && !first.startsWith('--') ? first : 'edge';
    return {
      cmd: `sweep-${kind}`,
      args: { ...common, frames: flag('--frames'), degrees: flag('--degrees') },
    };
  }
  if (cmd === 'link') {
    if (!first) throw new Error("link '<workbench url>'");
    const [frames, turn, orbit] = ['--frames', '--turn', '--orbit'].map(flag);
    return { cmd, args: { ...common, link: first, frames, turn, orbit } };
  }
  if (cmd === 'flicker') {
    const [path, radius, height, speed, frames, dist, el, step] = [
      '--path',
      '--radius',
      '--height',
      '--speed',
      '--frames',
      '--dist',
      '--el',
      '--step',
    ].map(flag);
    const settled = words.includes('--settled');
    return {
      cmd,
      args: { ...common, path, radius, height, speed, frames, dist, el, step, settled },
    };
  }
  if (cmd === 'transmit') {
    return { cmd, args: { ...common, doc: path(flag('--doc')), av: flag('--av') } };
  }
  const ab = json(flag('--ab'));
  return { cmd, args: { ...common, ab, poses: flag('--poses'), pose: flag('--pose') } };
}

/** Repeats a command every time a source the page loaded is saved, until killed. */
async function watch(words: readonly string[]): Promise<void> {
  const port = await target();
  const { cmd, args } = parse(words);
  for (;;) {
    const { revision } = await send(port, 'status', {});
    console.log(JSON.stringify(await send(port, cmd, args)));
    await send(port, 'wait', { since: revision });
  }
}

async function main(): Promise<object | undefined> {
  const words = argv.filter((word, i) => word !== '--port' && argv[i - 1] !== '--port');
  if (words[0] === 'start') return start();
  // Two folders of PNGs need no bench.
  if (words[0] === 'compare') return compareShots(resolve(words[1]!), resolve(words[2]!));
  if (words[0] === 'list') {
    return { ok: true, worktree: PROJECT_ROOT, live: await liveBenches() };
  }
  if (words[0] === 'watch') {
    await watch(words.slice(1));
    return undefined;
  }
  if (words.includes('--once')) return once(words.filter((word) => word !== '--once'));
  const { cmd, args } = parse(words);
  return send(await target(), cmd, args);
}

/** One command on a bench of its own, stopped afterwards. */
async function once(words: readonly string[]): Promise<object> {
  const { cmd, args } = parse(words);
  const started = (await start()) as { ok: boolean; port: number };
  if (!started.ok) return started;
  try {
    return await send(started.port, cmd, args);
  } finally {
    await send(started.port, 'stop', {});
  }
}

try {
  const result = await main();
  if (result) {
    console.log(JSON.stringify(result));
    if ((result as { ok?: boolean }).ok === false) process.exitCode = 1;
  }
} catch (error) {
  const message = error instanceof Error ? error.message : error;
  console.log(JSON.stringify({ ok: false, worktree: PROJECT_ROOT, error: message }));
  process.exitCode = 1;
}
