# ENDY Vision — Conductor Lab 0.2

An opt-in alternative to legacy Layered Lab 0.1. Quick and selective 3x3 are untouched.

## Six-pass circuit
1. Subjects and objects, full original image, independent of other readings.
2. Structure and action, full original image, independent of other readings. Architecture-specific spatial relations (setbacks, overhangs, recesses) and human pose are both within the remit; does not auto-classify genre.
3. Context and light, full original image, independent.
4. Seating/organization: receives all three reports, arranges scene hierarchy and spatial relations; no winner selection, no discarding unique details, marks apparent conflicts.
5. Tuning/reconciliation: receives organized map and all raw reports, sees original image; aligns compatible statements, separates true contradictions from gaps, ranks significance to main depicted scene, recovers useful details omitted during organization. Unresolved uncertainty remains labeled.
6. Final conducting: sees original, organization, tuning, and all three raw reports; produces coherent user-selected syntax and complete result. Not allowed to add new facts.

## Design contract
- Organize first, reconcile second; not arbitration as aggressive fact filtering.
- Preserve detailed observations and salient geometry even if one reader alone noticed them.
- No majority voting. Shared bias across readings is possible.
- Report uncertainties, with priority relative to the visual reconstruction task rather than rigid category labels.
- This is NOT a hard guarantee of more accuracy; compare against original Quick on actual images.
- All six calls sequential; no retries; stage durations and intermediate reports shown in UI.
- The previous main output is captured as baseline for manual side-by-side comparison.
- Only publish completed final output; failure keeps previous output.
- All state remains in-page, no Card/Bridge changes, no persistent report storage.
- Independent extra panel and script, separate from legacy Layered Lab 0.1.

## Regression tests performed in JavaScript harness
- Six calls performed in correct stage order.
- First three observer prompts do not contain another observer's outputs.
- Seating sees all observer outputs; tuning sees seating; conducting sees tuning and originals.
- Previous prompt retained as baseline; final output published once after successful sixth stage.
- Failure in fifth stage preserves previous prompt, exposes completed intermediate reports.
- Native script syntax checked in V8.

## Limitations
- Live Perchance and Android performance are not yet measured.
- The Conductor and tuner can still be mistaken; reports make errors inspectable.
- Six AI calls may be significantly slower than one Quick pass.
- No targeted crop re-observation, no automatic Adaptive router, no concurrent calls, no persistence.
- Only standalone Vision is updated by the pinned loader; embedded popup remains pinned to its deployed version.
