# ENDY Vision v0.7.2 — Workspace layout refinement

Goal: image display should never push down the brush and analysis controls.

## Desktop
Left: one large drag/drop area, containing the source image preview (same underlying #previewFrame and freehand canvas overlay), Browse files, Browse photos and upload status. Large drop area with a clear empty-state.
Right: Quick / Precise / Painting, Precise progress, brush size/Clear/Focus/type, focused area result and its explicit Apply, final output and actions, open Analysis settings, and collapsed Precise reports.
The image and controls are now siblings in independent grid columns; resizing an image no longer moves the brush toolbar.

## Mobile
Single-column layout retained, image/upload area first, then analysis tools and final output.

## Behavior
- Source image preview was moved INSIDE the existing #drop node. The same drag/drop and browse event listeners remain on #drop, so image pixels and empty background belong to the same drop zone.
- Native refresh toggles #drop.is-loaded when a preview is ready, replacing the empty-state graphic with the actual preview.
- No changes to image decoding, AI calls, mask/Focus/Apply logic, saved preferences, sound, cards, Studio Bridge or standalone Send to Image.
- Analysis settings uses native details open attribute: expanded on each page load and manually collapsible if the user chooses.

## Validation
- Unique DOM ids, matching tag counts, exact control placement and no missing source/target sections.
- Script parsing for updated engine and loader.
- Quick, Conductor, Focus/Apply, audio and standalone Bridge still loaded with unmodified implementations.
- Pending real-browser verification on desktop and Android.
