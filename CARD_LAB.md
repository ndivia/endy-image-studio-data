# ENDY Vision Studio — Card Lab 0.1

Experimental branch from the working native Vision Studio v0.3. The published branch and original Perchance bridge are not changed.

## Operation

Use the native loader from this branch in a **separate** Perchance generator with the same `visionNativeAI` adapter as v0.3. Classic mode is the default and retains all current presets, syntax profiles, shaping and advanced options. Select **ENDY Card Protocol 1.0 · experimental** under Output mode to switch to Card extraction. Length is retained; classic generation settings do not affect Card output. Copy the output or export `endy-card.json` only after successful validation. Raw model responses are available in the diagnostic details. An incomplete/invalid response remains visible and cannot be exported as a Card.

## Contract under test (not a frozen universal specification)

The model returns compact JSON of natural-language strings; the normalizer wraps each whole string as `{ "format": "natural", "text": "..." }`, never tokenizes or rewrites it. It adds fixed protocol metadata. The universal Card includes `schemaVersion: 1`, `protocolVersion: "1.0"`, `subjects`, `scene`, `style`, `additionalText` and `output`. Unknown extensions in an already valid Card are preserved on validation and export. The experiment is natural-language only, not a mixed-format importer. The model must provide all fixed keys. Empty fields remain empty; a scene with no subjects uses `subjects: []`. Duplicate subject IDs, missing fields, invalid JSON and fields exceeding 1000 characters are rejected, not repaired or truncated. The 1000-character limit is provisional and based on the current Character custom detail length limit.

## Character Studio 0.3.2 mapping proposal

The current Character Studio native preset importer accepts schemaVersion 0.1.0 or 0.2.0 and subject/phys/pose/outfit kinds; it does not yet support ENDY Card Protocol 1.0. Do not feed a universal Card to the existing preset importer as if it were a legacy preset. This branch does not modify Character Studio.

Each nonempty natural field must be copied whole into the target Custom detail. Proposed mapping for a selected subject:

| Card path (relative to subject) | Custom home |
|---|---|
| character.attributes.classification | phys / Classification |
| character.attributes.bodyProportions | phys / Body & proportions |
| character.attributes.additionalBodyProportions | phys / Additional body proportions |
| character.attributes.faceEyes | phys / Face & eyes |
| character.attributes.facialDetails | phys / Facial details |
| character.attributes.hair | phys / Hair & surface |
| character.attributes.surface | phys / Hair & surface |
| character.attributes.extensions | phys / Extensions & details |
| character.attributes.specialFeatures | phys / Special Features |
| pose | pose / Posture & orientation |
| expression | pose / Expression & gaze |
| outfit.attributes.description | outfit / Wardrobe |

Do not silently populate ordinary catalog fields, infer tags, choose a subject automatically when multiple subjects exist, replace occupied Custom values, or rewrite descriptions. Preserve unrelated Card blocks and unknown extensions in the eventual receiver and retain the original universal Card when exporting. Empty values must not erase existing fields. The current Character UI's Custom cleanup trims whitespace and caps length, so exact preservation must be checked in the real receiver; it is not demonstrated by the Vision tests.

## Tests

Run `node tests/card-protocol.test.cjs` after cloning this branch. Synthetic protocol checks do not constitute a real C01–C12 pass. See ENDY_CARD_TEST_LOG.md for the experiment status. Start real testing with C01, C02, C03; then C07, C08, C09, C10 and C11. No changes to the published Pages configuration are required. No cross-Studio Send actions are implemented in this experiment; use manual file export and a compatible experimental receiver.
