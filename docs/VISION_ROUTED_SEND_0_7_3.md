# ENDY Vision v0.7.3 — Routed Send to Image

## Exactly one send button at a time
The output preset drives routing. Scene description -> Send to Image Scene; Character description -> Send to Image Character; Style description -> Send to Image Style. All other presets -> Send to Image Prompt (Free Prompt editor).
The originating output's preset is retained when the preset menu is changed afterwards; a mismatched preset falls back to generic sending rather than silently redirecting stale text. Manual edits do not reclassify the output.

## Transport
The existing ENDY Bridge 1.0 text.apply action supports an optional string profile property; no protocol change. The sender transmits text and profile ("prompt|scene|character|style").
An older Image receiver may only support prompt; for specialist routes Vision explicitly requires an image.hello/image.ready routes list advertising the exact destination. Without it no text.apply is attempted for specialist destinations.
Generic prompt sends accept older Image responses without a destination property; specialist routes require acknowledgement matching destination.

## Desktop / Android
Independent tabs retain the prior handshake and Android clipboard backup. The Image URL carries only a route enum (endyTabsTarget), never creative text, for a manual Android paste into the correct field if the handshake stalls. Image must be upgraded separately.

## Embedded Vision
Image embedded Vision adapter must forward the optional profile; the new Image build pins matching Vision and declares supported route names.

## Scope
No Card protocol changes, no automatic generation, no new Bridge action. Legacy Quick/Precise/Painting and Focus remain unchanged. No general preset goes to a specialist slot.
