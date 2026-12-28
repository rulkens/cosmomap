/** The rows of a VizieR `asu-tsv` answer; `table` picks one when the file holds several. */
export function readVizierTsv(text: string, table?: string): Record<string, string>[] {
  const rows: Record<string, string>[] = [];
  let header: string[] | null = null;
  let wanted = table === undefined;
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.startsWith('#Table')) {
      wanted = table === undefined || line.split('\t')[1]!.replace(':', '').trim() === table;
      header = null;
    } else if (wanted && line.trim() && !line.startsWith('#')) {
      if (!header) {
        header = line.split('\t');
        i += 2; // the units line and the dashes
        continue;
      }
      const cells = line.split('\t');
      rows.push(Object.fromEntries(header.map((key, c) => [key, (cells[c] ?? '').trim()])));
    }
  }
  return rows;
}
