# ENDY Vision v0.7.9 — 3ND-RY RC1.6 test connection

## Changes: Vision only
- The exact 3ND-RY Image mini-avatar is reused as one 38px action between the existing routed Send to Image buttons and Copy. Only Comment and Refine are listed. No separate comment/output panel. All feedback stays in the existing sendStatus line; analytical responses stay in 3ND-RY's chat.
- Standalone public Vision mounts the existing 3ND-RY guest at https://null.perchance.org/endy-companion, using namespace 3ndry-image-bridge/0.4.15, a per-mount random token, exact window.source and origin checks, and ready/init/ready_ack handshake. The dock has the same compact/open/expanded responsive states and does not intercept clicks outside its footprint. It is never mounted when an acknowledged Image host exists.
- Comment forwards field_import(intent:comment,source:vision); Refine forwards field_import(intent:refine,source:vision). Field derives from the output-producing preset scene/character/style or falls back to prompt. Both send ONLY the current visible Generated output text after user click, max 4,000 chars. 3ND-RY itself owns AI work; no second model call in Vision and no automatic writing to Generated output.
- After 3ND-RY exports a prompt, its Send to... action can invoke the existing standalone Vision->Image sender; only a confirmed applied result is reported as successful. No prompt source or destination is reclassified silently. Failed/unknown outcomes do not auto-retry.
- Image-hosted Vision uses the already authenticated Image RC1.6 3ndry-vision-refine/1 relay for Refine. The Image parent remains responsible for revealing the existing assistant. Host Comment is disabled: Image RC1.6 does not provide a Comment relay, and creating a second guest inside the Image overlay would violate the architecture. A host extension would be needed later to support Comment there.
- No changes to private Image code, the 3ND-RY guest, Vision analysis, painting, legacy routed Image transport or public Studio header/navigation.

## Verification
- Static JS syntax, unique IDs, balanced major tags, preserved current header and avatar, buttons in correct position, unchanged analysis engine and Send to Image bridge.
- Simulated standalone authenticated guest handshake, Comment, Refine, export card -> Image and acknowledgement.
- Simulated Image-hosted route without local guest, Refine forwarding and unsupported Comment disabled.
- Live Perchance, iframe security policy, mobile appearance and 3ND-RY RC1.6 AI run still require browser verification.
