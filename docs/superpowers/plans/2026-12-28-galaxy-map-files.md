# A galaxy's maps get their own file

**Goal:** a galaxy document is small, readable JSON. Its five maps sit beside it in one compressed
binary, and each arm is written once. No visible change to any galaxy.

**Rulings (owner, 28 Dec 2026):** "these maps should be stored in their own files, not in the json.
I'm sure you can properly compress them so they dont take this much space"; "The arms are also stored
twice in every file - make sure we only store them once."

**Ruling (owner, 28 Dec 2026), on the maps as pictures:** "ideally, for now, I'd like to be able to
inspect them in finder. Perhaps there could be a build step to make the bin from it." So the pictures
are the source and the `.bin` is a build output.

**Ground preparation:** none needed: `galaxyMapCodesOf` / `galaxyMapOfCodes` were already the only
two readers and writers of a map's cells, and one parser and one serializer held the file format.

## Measured (81 documents)

| | Size |
| --- | --- |
| today, all in JSON | 135.5 MB |
| JSON without maps and second arm list | 1.9 MB |
| maps, light at 12 bits | 26.5 MB |
| maps, light at 10 bits | 22.1 MB |

Lossless WebP is about 10 % smaller, but reading its pixels goes through a canvas, and Brave alters
canvas reads. Gzip is read with `DecompressionStream`, as the volume bricks already are.

## The file format (version 7; version 6 is no longer read)

`m51.json` beside `m51.maps.bin`:

```jsonc
"maps": {
  "file": "m51.maps.bin",            // null: a galaxy painted from its arms, which stores no maps
  "dust":  { "grid": { … }, "bits": 8 },
  "old":   { "grid": { … }, "bits": 12 },
  "young": …, "lineLight": …, "colour": …,
  "regions": […], "edge": {…},
  "curves": ["a1", "a2", { "id": "a3", … }]
}
```

- `curves`, one rule: a curve equal to the one of the same id in `arms` is written as that id. Any
  other (moved or deleted by hand since the maps were made) is written out. Order is kept.
- With `file: null`, the five map entries are absent and the reader fills in `unpaintedMaps`.
- `file` is a bare file name, resolved against the document's own URL. A name with a slash is refused.

The binary is gzip over the five maps in the fixed order dust, old, young, lineLight, colour. Per map:

| `bits` | Cell | Bytes |
| --- | --- | --- |
| 8 | code 0..255 | 1 per cell |
| 12 (or 10, see task 3) | 16-bit code / 2^(16-bits), rounded | 2 per cell: all low bytes, then all high bytes |

Before that, each cell is its difference from the row above, then from the cell to the left (the first
row and column against 0). 8-bit differences wrap modulo 256; wider ones are zigzagged into 16 bits.
No header: the JSON gives grids and bits, and a wrong total length is an error naming both lengths.

### The pictures (source of the binary)

`data/raw/galaxy-dust/maps/<id>/{dust,old,young,lineLight,colour}.png`: greyscale, lossless, one pixel
per cell (columns x rings with ring 0 at the top; square grids as they are). 8-bit for an 8-bit map,
the full 16-bit codes for a wide one.

`npm run build-galaxy-maps [-- id...]` (`tools/galaxy-dust/buildGalaxyMaps.ts`, default every
document) reads `documents/<id>.json` and its pictures and writes `documents/<id>.maps.bin`. It
reduces 16 bits to the JSON's `bits`, refuses a picture whose size or depth disagrees with the JSON,
naming the file, and skips `file: null`. PNG reading and writing are in tools only, with `sharp`.

## Contract

```ts
// In memory a map holds its codes, not text. The array type says the precision: no `bits`.
export type GalaxyMap = {
  readonly grid: GalaxyMapGrid;
  readonly codes: Uint8Array | Uint16Array; // 16-bit: 257 to one 8-bit step
};

// GalaxyMaps gains where its maps were read from, null when painted or not yet written. The bits
// travel with the name, so that a downloaded JSON says what the binary holds.
readonly file: { readonly name: string; readonly wideBits: number } | null;

packGalaxyMaps(maps: GalaxyMaps): Promise<Uint8Array>;
parseGalaxyDocument(text: string, packed: Uint8Array | null): Promise<GalaxyDocument>;
fetchGalaxyDocument(url: string): Promise<{ document: GalaxyDocument; text: string }>; // both files
```

Names may change where the code suggests a better one; one public symbol per file.

## Workbench

- Opening from the picker or a link: `fetchGalaxyDocument`.
- Download and Copy write the JSON only. A hand edit never changes the stored maps, so the file keeps
  naming the ones it came from.
- Opening a local file whose `maps.file` is not null: the file of that name chosen with it, else
  among this checkout's documents. In neither: "needs m51.maps.bin: choose it together with the
  .json".
- A painted galaxy saves `file: null` and is painted again on opening. An invented galaxy that is not
  painted (irregular, lenticular, elliptical) has maps of its own: Download writes its `.maps.bin`
  beside the JSON, and Copy asks for a download.

## Tasks

- [x] **1. In memory.** `GalaxyMap` holds `codes`; readers, writers, blend, worker transfer and tools
  follow. File format unchanged for now (base64 only inside parse and serialize). No picture change:
  existing map tests stay green with the same numbers.
- [x] **2. The file.** Version 7 as above, writer (`assembleGalaxies.ts` writes the JSON and the
  pictures, then calls the build step's function, so the `.bin` is never stale; one function writes
  the `.bin`), the pictures and `build-galaxy-maps`, the raw data registry's description, all readers (workbench,
  links, bench, `loadMilkyWayDocument`, `tools/galaxy-shapes/utils/readMeasuredLight.ts`, vite's
  documents watcher), tests:
  - `round-trips every map at its stored precision` (8-bit exact; wide within half a step)
  - `writes an arm the maps agree with as its id`, `writes a moved arm's old line out`, `keeps the
    line of a deleted arm`
  - `refuses a maps file of the wrong length`, naming both lengths
  - `opens a painted galaxy without a maps file`
  - `round-trips every value of a 16-bit greyscale PNG` (sharp easily drops to 8 bits or applies gamma)
- [x] **3. Convert the 81 installed documents** with a one-off script (not committed): it reads version
  6 and writes to a NEW folder, per set (12 and 10 bits), the JSON and the `.bin` built by the build
  step's function from the pictures (`maps/`, once, shared by both sets). It checks each against its
  source: every number and arm equal, the pictures exactly equal, the `.bin`'s 8-bit maps equal and
  wide maps within half a step. The controller installs them.
- [x] **4. Pictures (controller).** M31, M81, M51, NGC 628, NGC 1300, the Milky Way, before and after,
  at the default view, a close-up and with exposure raised, at 12 and at 10 bits. 10 only if it cannot
  be told from today. Outcome: the pictures match at 12 bits, so 12 stays.

## Definition of done

- Types, lint, full tests green; no `atob` / `btoa` left in the galaxy code.
- The 81 galaxies open in the workbench; `?milkyWayPreset=` works in the app; an edited M51 can be
  downloaded and opened again with its edits.
- README of the workbench and `GalaxyMap`'s comment describe the new files.
