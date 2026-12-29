# ENDY Vision v0.7.6 — Output-first controls and report cleanup

## Requested workspace
Vision right column now begins with Generated output, its result textarea, Send to Image (generic or corresponding specialist), Copy / Clear / Undo and transfer status. The three mode buttons (Quick, Precise, Painting), Precise progress, brush toolbar, and focused area result follow directly below the output controls. Analysis settings remains open by default below; Precise · detailed reports remains collapsed below settings.

The left column remains the unchanged large image drag/drop and photo-preview zone.

## Distinguishing reports
Precise · detailed reports documents the intermediate observer readings, scene arrangement, tuning, and final result of six-stage analysis. Technical log is an internal event/error trace, not another visual-analysis report. Its <pre id=log> runtime sink remains present but the outer panel is hidden from regular UI.

## Scope
Only native/interface.html, CSS spacing, and cache-bust versions in native/loader.js changed. No changes to image selection, Quick, Precise, Painting, Focus/Apply, Image transfers, Bridge payloads, permissions or configuration.

## Validation
Stable DOM identifiers, unique IDs, balanced tags, exact ordering of the source image area and output/actions/settings/reports, retained #log sink, and unchanged Bridge and engine load references. Live Chrome/Android verification remains pending.
