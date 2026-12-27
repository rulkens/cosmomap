/** One run of the draft bake; `signal` stops its process. */
export type DraftBakeRequest = {
  readonly id: string;
  readonly onLine: (line: string) => void;
  readonly signal: AbortSignal;
};
