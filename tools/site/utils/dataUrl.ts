export function dataUrl(data: string | Buffer, mime: string): string {
  return `data:${mime};base64,${Buffer.from(data).toString('base64')}`;
}
