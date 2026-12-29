# ENDY Vision v0.7.5 — Canonical Bridge status-only acknowledgement

## Root cause
ENDY Bridge 1.0 on the Image receiver calls the handler, which returns an object such as {status:'applied',destination:'scene'}, but the bridge terminal intentionally responds only with {status:result.status}. The Vision 0.7.3/0.7.4 sender erroneously treated the missing destination as ROUTE_ACK_MISMATCH, even after a successful remote apply. The image may already have been modified when the error is displayed. Do not retry blindly.

## Fix
- Standalone Vision sender accepts a canonical status-only applied acknowledgement, after profile has been validated against routes explicitly advertised by Image (image.hello/image.ready) and sent in the validated text.apply payload. It no longer expects a destination from Bridge.
- Vision engine accepts status-only applied, and still rejects a direct embedded adapter that sends a concrete but incorrect destination.
- All unsupported-route, sender validation, no automatic retry and uncertain timeout guards remain intact.
- Image 2.0 v0.16.1 and Bridge remain unchanged.

## Tests
Ran an in-memory simulation using the actual pinned Bridge 1.0 validation/bridge implementation: prompt, scene, character and style requests reached the Image handler with the correct profile, and replies were canonical status-only objects.
Simulated Vision sender/engine paths: status-only success for all routes; advertised route guard rejects unsupported destinations; direct mismatched destination rejected; cancellation preserved.
No live-browser test performed.