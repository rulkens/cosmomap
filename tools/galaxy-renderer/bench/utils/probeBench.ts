import type { LiveBench } from '../../@types/bench/LiveBench';

const PROBE_TIMEOUT_MS = 10_000;

/** The bench answering on `port`, from whatever checkout; null when none does. */
export async function probeBench(port: number): Promise<LiveBench | null> {
  try {
    const response = await fetch(`http://localhost:${port}/__bench/cmd`, {
      method: 'POST',
      headers: { 'x-bench': '1' },
      body: JSON.stringify({ cmd: 'status', args: {} }),
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });
    const reply = (await response.json()) as Partial<LiveBench> & { ok?: boolean };
    if (!reply.ok || reply.port !== port) return null;
    return { port, worktree: 'unknown', ready: true, pid: 0, ...reply };
  } catch {
    return null;
  }
}
