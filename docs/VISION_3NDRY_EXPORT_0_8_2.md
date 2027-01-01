# ENDY Vision v0.8.2 — 3ND-RY output: honest AI acknowledgement and confirmed Image transfer

## User report
- After asking 3ND-RY to comment on a Vision prompt, the chat only displayed the text imported from Vision.
- Sending an export card to Image opened the Image tab but did not show the exported prompt.

## Two separate facts
- The Vision host already sends field_import with intent:'comment' or intent:'refine', source:'vision'. The 3ND-RY guest is responsible for actually starting its AI. A generic field_import_ack can mean the text was merely imported, rather than AI started. Vision's former generic 'received' message hid this distinction.
- The guest's Send to… action reaches the Vision host via asynchronous postMessage. A browser popup opening from that handler cannot reliably carry the original user activation to the independent-tab Image sender. It may open a tab without obtaining a confirmed Bridge text.apply.

## Vision-only correction
- Preserve the original field_import intent and source; no duplicate model calls are added in Vision. Show the guest's exact message on field_import_ack, and call out a context-only result that explicitly says 'no AI request made'. Refine is only available as a real AI task when the installed guest implements RC1.6.
- After an authenticated guest exports a prompt via transfer (auto mode), stage an immutable text+route snapshot and render one temporary 'Open & Send to Image' button *inside the existing sendStatus line*. No permanent panels.
- On a direct click in Vision, call the original window.visionSendToImage(snapshot.text,snapshot.field) synchronously. Its existing dialog and Image Bridge 1.0 handshake remain in charge. Never launch Image directly from an incoming guest message; never retry automatically.
- Report transfer_ack ok:true only if Image reports status:applied. Treat cancelled, launched-unconfirmed, timeout, disconnection, rejection as not confirmed. Tell the user to check Image before retrying. Do not silently interpret guest append/replace as route-level replace; reject with a clear Auto instruction.
- No changes to the Image 2.0 host, Perchance 3ND-RY guest, Vision analysis, standalone Image sender, or navigation.

## Validation
- Source JS parses, stable DOM IDs and original standalone sender module preserved.
- Mock guest ready/init/ready_ack handshake, card export stashing without popup, explicit Vision click, original sender invocation and applied ack passed.
- Hosted Vision still does not duplicate the assistant and uses Image's existing Refine relay.
- The *AI* commentary still depends on the actual installed guest; Vision cannot force a model call when the guest only imports context. Live browser test remains necessary.
