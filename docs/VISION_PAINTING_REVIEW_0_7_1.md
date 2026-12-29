# ENDY Vision v0.7.1 — Painting, Review & Desktop Split

## UI choices
- Removes Idea icon from Vision's top-right Studio switcher only. The Idea tool remains available elsewhere.
- Top actions remain Quick / Precise / Painting; Painting toggles drawing directly and replaces the separate Painting On control.
- Brush toolbar below the source image has diameter, Clear, Focus and focus-type dropdown.
- Focus is NOT an application action: it runs one local AI observation without touching final prompt.
- Focused area result is an editable local text field below the brush; changes are reviewed by the user.
- Apply to Final Prompt makes the second AI call, reconciling the user-reviewed local observation with the existing full-image prompt, then publishes exactly once on success.
- If no current-image global prompt exists, Apply creates a local-only prompt instead of incorrectly refining text from a prior image.
- Changing the image, mask or focus setting invalidates the previously focused reading, preventing accidental application to a different area.

## Original Furry Generator controls
The 12 original advanced visual-priority choices already exist in options.json, but app.js previously filtered them to only four because the old hidden Focus UI was present. The filter is removed; all twelve now appear under Advanced options. Checkbox selections are stored locally. Preset, output length, syntax, prompt shaping and custom instructions are preserved.

## Layout
At desktop widths >= 880px: image upload, Quick/Precise/Painting, source preview and brush controls in left column; final prompt, its actions, collapsed Analysis settings and Precise reports in right column. Narrow screens stack vertically.
Legacy 3×3 controls remain hidden in a compatibility shell; no user-visible grid is restored.

## Scope & limitations
No changes to Quick model prompts, Precise six-stage conductor, Card, Image Studio, Bridge or Perchance AI adapter.
Selected-area input to AI is still an image crop with painted pixels un-dimmed and context darkened; this depends on the vision model respecting the mask. No claim of pixel-perfect recognition. URL import from the original Furry popup is NOT added here, because external-image browser CORS/reliability was not validated.

## Tests
Static: unique DOM ids, balanced markup, correct layout placement, all advanced controls wired, audio Focus/Apply warm-up, no Bridge changes.
Simulated: Painting pointer stroke enables Focus, Focus produces one local reading and no final write, editing local text changes the Apply evidence, Apply commits once, model failure preserves final prompt, new image/mask invalidates reading, absent global prompt does not use a prior image's text.
Live desktop and Android verification still required.
