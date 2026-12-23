# ENDY Vision v0.6.3 — Analysis completion sound

A short, gentle two-tone chime (~0.35s) using native Web Audio (no external sound files or services). Enabled by default, with persistent on/off setting, Test sound control and an accessible status label.

Success-only notification for:
- Quick Analyze image
- Selective Analyze Focus / Analyze Selection
- Refine Global Prompt, including "no correction needed" completion
- Conductor final success after all six phases validated and the generated result was applied

No sound for failed, aborted, stale or incomplete work. Conductor only sounds ONCE at the end, not between stages. Native trigger clicks warm up an AudioContext within user activation to improve Android compatibility. Background audio playback remains browser-dependent.

Quick analysis, AI instructions, Card, Bridge, standalone tabs and Image were not otherwise changed.

Tests: JS syntax checks; mocked AudioContext for enabled playback, disabled playback and persistent mute. Live Android/Perchance audio behavior still requires device testing.
