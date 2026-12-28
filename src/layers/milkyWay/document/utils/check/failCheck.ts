export function failCheck(path: string, message: string): never {
  throw new Error(`${path}: ${message}`);
}
