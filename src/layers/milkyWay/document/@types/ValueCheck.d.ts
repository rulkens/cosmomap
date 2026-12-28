/** A parser's own check of one value: it throws, naming `path`. */
export type ValueCheck = (value: unknown, path: string) => void;
