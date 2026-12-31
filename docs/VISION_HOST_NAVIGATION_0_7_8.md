# ENDY Vision v0.7.8 — Host-aware navigation to Image

Scope: ONLY the Image icon within Vision's existing studio header. This patch is based on the actual live public Vision HTML pinned at fc1da4f998fe2f033d91a05e1ce543870746e69f, retaining its newer EndyCS 1.3 header, embedded logos/banners, CSS, all editing tools and the existing AI/Bridge engines. The live commit is merged into the development branch's tree; no earlier header is restored.

Per VISION_CHAT_ADDENDUM:
- Image opens public Vision in its own iframe and leaves Image mounted.
- Vision sends a minimal postMessage {ns:'endy-studio-vision/1',type:'hello'} to its parent on mount.
- Vision accepts ONLY an event originating at window.parent, with a Perchance HTTPS origin and exactly ns / type:'host_ack' / studio:'image'. It stores event.origin exactly.
- Once host_ack was received, clicking Image prevents default browser navigation and sends {ns,type:'close'} to the verified host origin, returning to the existing Image workspace without reloading it.
- Without host_ack, clicking Image continues the original https://perchance.org/endy-image target=_blank behavior.
- Other navigation icons retain their existing behavior.

No 3ND-RY, Refine, transfers, output fields or Image source code has been modified.

Validation: 8 simulated cases including embedded hello, standalone/no-ack fallback, malicious origin, wrong source/studio, valid host acknowledgement, exact target origin, and absence of any AI/field transfer. Public Image/Perchance real iframe integration has not been run from this environment.
