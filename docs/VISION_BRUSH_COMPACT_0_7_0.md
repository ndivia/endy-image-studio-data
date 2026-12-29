# ENDY Vision v0.7.0 — Brush & Compact Controls (experimental)

## Intent
Replace visible 3x3 rectangle selection with user-painted spatial focus. Reduce visual clutter; three main actions appear immediately below image upload while stored dropdown preferences are reused. Minimize new dependencies, preserve Quick/Precise/Bridge semantics.

## Modes
- Quick: existing one-call Analyze image engine, selected preset/syntax/length/shaping unchanged; immediately accessible after upload.
- Precise: unchanged Conductor six sequential AI calls, with stage progress and reports in collapsible Precise details.
- Custom: user chooses Focus or writes Custom instructions. With no painted area, performs a focused full-image reading and formats it with the current output options. With a brush mask, first reads only highlighted pixels; if a prompt exists for THIS IMAGE, a second call revises only that area in the global prompt. If no current-image baseline exists, a second call formats a local-area prompt without importing a stale prompt.

## Brush
Paint area toggle activates freehand pointer/touch drawing; off allows mobile scrolling and normal image interaction.
Adjustable diameter (4–38% of shorter image side), persistent size and focus preferences, Clear mask. Mask stores arbitrary painted shapes at up to 1200 px and is drawn as a translucent turquoise overlay.
For Custom, the image transported to AI is bounded only for file efficiency. Pixels outside the painted mask are darkened, not interpreted as part of the selection. Prompt explicitly warns against describing artificial darkening or crop boundaries. Added context margin preserves local relations.
No selected mask pixels, external servers, storage of source image or output, Card modifications or Bridge protocol changes.

## UI
Primary action buttons Quick / Precise / Custom below Browse files / Browse photos.
Image preview and slim brush toolbar, then collapsed Analysis settings with a compact four-column (mobile two-column) grid. Existing saved dropdown preferences remain. Completion sound and advanced options move inside the settings panel. Precise reports are tucked into a collapsed details control.
Legacy 3x3 UI retained in a hidden compatibility shell for rollback only; not available as a user control.

## Verification
- V8 syntax validation for all changed JavaScript.
- Verified required unique element IDs and balanced key HTML tags.
- Verified previous Quick, Conductor, standalone tabs, audio and configurations still wired.
- Simulated brush pointer events and Custom: requires focus when unpainted, valid painted-region revision (two calls) and fresh-image handling (no stale baseline).
- Browser/Android image file and gesture tests still pending. Current output should be compared to 0.6.3 before promoting to stable.
