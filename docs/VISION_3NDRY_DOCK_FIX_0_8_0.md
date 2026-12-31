# ENDY Vision v0.8.0 — 3ND-RY dock visibility and alignment correction

Reported regression after v0.7.9:
1. The assistant dock disappeared even after selecting Comment / Refine.
2. The robot button was vertically misaligned in the Send to Image / Copy action row.

Root causes:
- CSS used display:none for the iframe whenever it lacked .open. The guest sends its own ui-open message after receiving field_import, but the parent depended entirely on that later event to reveal the frame.
- The robot wrapper/button were fixed at 38px, while the adjacent action buttons are about 43.2px high. Its dropdown badge also protruded below the button.

Fix:
- Keep the guest iframe loaded and initialized while closed using visibility:hidden, opacity:0 and pointer-events:none rather than display:none.
- Immediately add .open before sending Comment / Refine; the guest's later ui message remains authoritative for open/close state. Closing the guest hides it again.
- Set both wrapper and button to the action row's 43.2px dimensions, center alignment and zero margin. Keep the 28px avatar and move the small menu chevron inside the button bounds.
- Bump UI to v0.8.0 and cache-bust interface, CSS and assistant bridge.

No changes to Image, 3ND-RY guest, Vision analysis, Send to Image routing, or the host Refine protocol.

Validation:
- JS syntax checks passed.
- Simulated standalone handshake: dock hidden after ready_ack(open:false), visible immediately on Comment/Refine send, remains visible after guest ui(open:true), hides after ui(open:false).
- Static CSS checks confirm same 43.2px wrapper/button sizing, chevron inside bounds, no display:none on the iframe.
- Live Perchance browser/mobile verification remains required.
