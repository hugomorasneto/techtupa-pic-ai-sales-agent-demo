# Rebuild the English media

The recording uses a local synthetic US-English Kokoro voice (af_heart). It is an institutional narration, not Hugo’s voice. There is no music or voice cloning. The captions use actual cue lengths measured after synthesis. The city names have a pronunciation override.

Use Node 24, Python 3.12, Segoe UI, Poppler (pdftoppm), the Python packages below and a locally available Kokoro v1.0 fp16 model with voices-v1.0.bin. Model files and system fonts are not distributed. Run on Windows for the closest typographic match. Other fonts can change subtitle metrics. The scripts read only local model files.

~~~sh
npm ci
npm run build
npx playwright install chromium --only-shell
python -m pip install -r tools/requirements.txt
npm start
~~~

Keep the loopback server on port 4186. From the repository in another terminal, replace MODEL_DIR with the directory containing kokoro-v1.0.fp16.onnx and voices-v1.0.bin. Use a fresh work directory for another take.

~~~sh
python tools/voice.py MODEL_DIR work
node tools/preview.js
node tools/record.js work
python tools/assemble.py work media
python tools/verify_movie.py work media
node tools/covers.js media
python tools/proof.py media
~~~

[Preview](../tools/preview.js) captures real states in fresh contexts. [Recording](../tools/record.js) uses the timeline and Chromium screencast events. It draws a pointer for headless Chromium, performs real clicks, limits requests to the local server, checks the reopened draft and retains compositor timestamps. The recording context permits the pointer style. Normal [browser tests](../tests/browser/journey.spec.js) retain the site policy.

[Assembly](../tools/assemble.py) holds each captured frame for its observed duration, normalizes the voice and renders captioned and clean editions at 30 fps. [Verification](../tools/verify_movie.py) decodes both streams, checks format and cue boundaries, extracts frames and measures loudness. Inspect the strips and listen before releasing another take. [Covers](../tools/covers.js) use a crop of the real draft. [PDF production](../tools/proof.py) embeds Inter and checks selectable text before rendering all six pages.

Reference take · 79.95 seconds, 1920 × 1080, H.264, 30 fps, mono AAC at 48 kHz, 23 caption cues, approximately −16.5 LUFS and −1.5 dB true peak. File hashes may vary between builds.
