# Connect it to real life (60 s, Arun + Priya, SVG + GSAP)
- Source is split: `head.html` + `rig.js` (shared rig from the Stack reel, plus palette overrides, hooks and Web Speech talk sync) + `scenes.js`. `build.py` concatenates them and inlines fonts, GSAP 3 and the logo (from ../logo-dark.png; fonts/GSAP as in ../build.py).
- Voiceover: Web Speech API, "Play with voice" button; each line's rate adapts so it ends inside its scene; speech is cancelled at the scene boundary.
- `?render=1` + `render.js` -> silent MP4; `audio.py` -> music-only bed. Paths point at /tmp/reel2.
