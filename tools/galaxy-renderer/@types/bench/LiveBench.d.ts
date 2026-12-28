export type LiveBench = {
  readonly port: number;
  /** Checkout the instance serves; `unknown` for one too old to say. */
  readonly worktree: string;
  readonly pid: number;
  /** False while its first boot is still running. */
  readonly ready: boolean;
};
