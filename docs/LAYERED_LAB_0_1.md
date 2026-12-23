# ENDY Vision — Layered Lab 0.1 (experimental)

## Purpose
Compare the existing single-call Quick/3×3 workflow with evidence-focused multi-pass analysis while keeping the production path intact.

## Procedure
1. Subjects: full image; subject count, appearance, clothing and attached items.
2. Pose & Action: full image; anatomy, posture, limbs, contact and gestures.
3. Context: full image; setting, placement, depth, dominant lighting and visible style.
4. Visual Arbitration: full image plus all three untrusted independent observation reports. Supported facts, prioritized conflicts and unresolved uncertainty are returned as JSON. It must not infer the truth from model consensus alone.
5. Final Synthesis: full image as cross-check, arbitration output as ONLY allowed fact set, formatting instructions from the existing Vision controls. Publish only once the final response succeeds.

The three observers are not told what other observers answered. All steps are sequential, never silently retried. Exactly five AI calls on a successful run. No prompt or image is written to URLs, storage or logs; results remain visible in the current page until a new image is selected. Layered Lab does not modify any Card or Bridge protocol.

## UI
An opt-in collapsed Layered Lab experimental section appears below the original Analyze image button. It exposes all intermediate reports, a visual arbitration audit and stage timings. Existing generated output is kept if any stage fails. Successful runs replace the current output using the same output field and selected format.

## Evaluation
Benchmark on the same 15–20 difficult images using Quick and Layered:
- Visible detail recall and unsupported additions.
- Subject count and attribute/limb ownership.
- Pose, action and contact correctness.
- Spatial relationships and material/lighting accuracy.
- Conflicts surfaced vs conflicts silently invented.
- Total processing time and number of successful completed runs.

Record raw outputs and ground-truth annotations manually. The model's priority labels are qualitative assessments, NOT calibrated confidence scores.

## Known limitations
- All observations may share biases when using the same underlying vision model.
- Arbiter is another model call, not a proof of correctness.
- A malformed arbiter JSON aborts the run instead of generating an unsupported final result.
- Five AI calls can significantly increase latency and provider usage.
- No Adaptive mode, freehand selection, automatic crop targeting, parallel dispatch or hard timeouts in this prototype.
- The standalone public Perchance page must be updated to a loader script pinned to the new commit before this optional feature appears. The embedded Image Vision popup can remain on its older pinned snapshot until deliberately upgraded.
- Desktop and Android real-world performance have not yet been certified.
