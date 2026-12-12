# DatanerdzAI cartoon reels (SVG + GSAP)
- `dnz-stack-hostel-plate.src.html`: source with placeholders; `build.py` inlines GSAP (npm gsap@3), Baloo 2 + Poppins woff2 (Google Fonts latin subset) and `logo-dark.png` into one self-contained HTML.
- `?render=1` pauses the timeline and exposes `window.__seek(t)`; `render.js` screenshots 1800 frames at 30 fps into ffmpeg; `audio.py` synthesizes music + SFX from the page's `window.SFX` cue list (`sfx.json`).
- Walk cycles use a footprint planner (planted feet are fixed in world space) + 2-bone IK for legs and arms.
- Paths in the scripts point at /tmp/reel; adjust before reuse.
