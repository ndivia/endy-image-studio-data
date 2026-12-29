# ENDY Vision v0.7.7 — Correct action order and brush visibility

Bug report: v0.7.6 moved Quick/Precise/Painting below the Send to Image buttons, reversing the expected sequence of analyze-then-send. The brush toolbar could also vanish entirely because its hidden attribute was set whenever no loaded image preview was present.

Fix:
- Under the Generated output textarea, display Quick / Precise / Painting first, followed by the brush size, Clear, Focus and focus-type controls, followed by the reviewed focused-area result, and ONLY THEN Send to Image / Copy / Clear / Undo.
- The toolbar exists and is visible continuously. With no source image or during busy states, its controls remain disabled; the overlay and painting interaction are still correctly limited to valid loaded images. Focus only enables when a painted selection exists.
- Move the version to 0.7.7 and invalidate only changed UI, CSS and brush modules. Keep 0.7.5 sender/engine Bridge fix intact.
- No changes to Quick, Precise, routed Image transfer, Image 2.0, or output generation logic.

Validation: DOM ordering and unique IDs, balanced tags, all four Send controls retained. Simulated brush refresh with no image, loaded image and busy state. Source image/preview and prompt settings untouched. Real Perchance + mobile browser smoke test remains pending.
