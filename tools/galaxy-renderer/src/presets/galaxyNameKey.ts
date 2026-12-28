// `ngc0628` and the seed's `NGC 628` are one galaxy.
export function galaxyNameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/^([a-z]+)0+/, '$1');
}
