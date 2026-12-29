# Vision 0.7.4 — Preset route display correction

Observed: switching from Character preset to Scene or Style can leave the generic Send button visible, as 0.7.3 required the newly selected preset to equal the preset associated with existing output. This incorrectly conflated the displayed button route with eligibility to send an already-generated result.

Fix: the visible Send to Image button always follows the CURRENT preset immediately:
- scene -> Scene
- character -> Character
- style -> Style
- other -> Prompt.

Safety: specialist send buttons remain DISABLED until the current image has a successful analysis with that same preset. A changed dropdown cannot relabel a previously generated Character result as Scene or Style. Empty output and loading/working states also disable the buttons. No automatic fallback to generic prompt for a specialist preset.

No changes to Image 2.0 v0.16.1, standalone Bridge, payload profile, or generation engines.

Verification: eight simulated route UI states including switching presets, old image, empty output; JavaScript syntax validation. Browser/Perchance live test pending.