/** What the agent has set on top of the tool's defaults; survives a page reload. */
export type BenchState = {
  readonly tuning: Record<string, unknown>;
  readonly render: Record<string, unknown>;
  readonly galaxy: Record<string, unknown>;
  /** Absolute path of the substituted ISM map, or null for the generated one. */
  readonly map: string | null;
  /** Absolute path of the galaxy document Map draws, or null for the bare address's galaxy. */
  readonly preset: string | null;
};
