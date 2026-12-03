# DISHAA frontend

A static landing page (the chat screen is being redesigned). Plain HTML, CSS and JavaScript. The 3D scene is the one build step.

- `index.html`: the page. It holds a flat inline SVG plane (SMIL) as the fallback for browsers without WebGL.
- `src/scene.js`: the 3D scene (three.js): procedural plane, exhaust trail, clouds. Strictly black, white and grey, no outside assets. Build with `npm install && npm run build:scene`, which writes `assets/scene.min.js` (committed). With reduced motion it draws one still frame.
- `styles.css`: black and white only. Font stack is Satoshi, then DM Sans.
- `app.js`: warm-up call to `/health`, `POST /ask` (PRD FR-23), safe rendering (text only, citation links limited to http and https), reduced-motion support, browser speech input where supported.
- `config.js`: set `API_BASE` to the deployed API URL. Empty means "API not deployed yet".

Run locally: `python3 -m http.server 8080` inside this folder, then open http://localhost:8080.

Deploy: S3 bucket behind CloudFront (Terraform, not written yet). The CloudFront origin must allow the API origin in CORS.

Not in v0.1: file upload (the add-files button is disabled; see R19) and the voice button falls back to disabled when the browser has no speech recognition.

3D plane model: `assets/models/plane.glb` (CC0, from zuujis-cc0/free-game-assets-aircraft, see `assets/models/PLANE-CREDITS.txt`). The licence has not been independently verified; re-check before the repo goes public. All materials are recoloured to greys in code. If the model fails to load, the procedural plane in `src/scene.js` is used.
