/**
 * The maps file a document's text names, or null for none. It is read from beside the document, so
 * a name with a slash is refused.
 */
export function galaxyMapsFileNameOf(text: string): string | null {
  const name = (JSON.parse(text) as { galaxy?: { maps?: { file?: unknown } } })?.galaxy?.maps?.file;
  if (typeof name !== 'string') return null;
  if (/[/\\]/.test(name)) throw new Error(`maps.file: a bare file name expected, ${name} found`);
  return name;
}
