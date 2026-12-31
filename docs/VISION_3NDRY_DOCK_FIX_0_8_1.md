# ENDY Vision v0.8.1 — Image-matched launcher and origin-safe handshake

Changes confined to Vision:
- Reuse the exact Image 2.0 3ND-RY launcher dimensions and visual language: 36px button, 28px avatar, cyan border/petrol background, external lower-right chevron, upper-right connection dot, green when connected.
- Reuse Image's menu placement, dimensions, typography, and colors.
- Replace Vision's fixed expected guest origin with the same validated Perchance-origin handshake used by Image. Vision now captures the actual origin of the iframe's authenticated ready message and sends init / subsequent messages back to that exact origin. This avoids leaving both actions disabled when Perchance serves the guest on a different valid subdomain.
- Keep the existing host-mode distinction: Comment remains disabled when Vision is embedded in Image because the current Image host relay exposes Refine only; Refine remains enabled. Standalone Vision enables both after the guest handshake.
- No changes to Image, 3ND-RY guest, Vision analysis, Send to Image routing, or the Refine host protocol.

Validation:
- JS syntax checks passed.
- Simulated handshake from https://perchance.org (different from the configured guest URL origin) now receives ready, responds to init at the observed origin, and enables both standalone actions after ready_ack.
- Simulated Image-hosted mode keeps Comment disabled and Refine enabled, without mounting a duplicate guest.
- Static checks confirm unique markup IDs, Image-matched 36px button and 28px avatar, status dot and original menu placement.
- Live Perchance verification remains required.
