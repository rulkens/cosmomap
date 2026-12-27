# galaxy-editor

The arm editor shared by two tools: `tools/famous-curator` (tracing a photo) and
`tools/galaxy-renderer` (editing a galaxy on its disc). Each brings its own store and picture.
The app never uses it, so it lives here, and `src/` cannot import it.

- `edit/`: commands on a drawing, and the pointer's hold on it
- `curves/`: curve and outline geometry only the editor needs
- `draw/`: SVG paths and handle places
- `spurs/`: the spur a picked arm is given
- `components/`: the SVG overlay, toolbar, arm list and key help
- `@types/`: the contracts between the editor and its host
