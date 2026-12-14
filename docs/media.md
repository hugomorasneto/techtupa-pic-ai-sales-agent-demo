# Rebuild V2 review media

The main video is an actual local Chromium recording using live GPT-5.4 mini and Supabase Postgres. The technical walkthrough uses annotated screenshots and a separate restricted cloud test summary. English narration is synthetic Kokoro af_heart. It does not imitate the owner. No customer data, model weights or system fonts are distributed.

Use Windows, Node 24, Chromium via Playwright, Python 3.12, Segoe UI, Poppler and the pinned Python libraries. Install with python -m pip install -r tools/requirements.txt. Use a private local MODEL_DIR with kokoro-v1.0.fp16.onnx and voices-v1.0.bin. Start in a fresh working directory with the repository contents and npm ci. The [supervised setup](openai-integration.md) is required for recording. Never run a paid take without budget approval.

~~~sh
npm run build
python tools/voice.py MODEL_DIR work/v2
node tools/record.js work/v2 --authorized
python tools/assemble.py work/v2 media
python tools/verify_movie.py work/v2 media
node tools/covers.js media
python tools/proof.py media
python tools/voice.py MODEL_DIR work/technical tools/walkthrough.txt
node tools/technical.js
python tools/technical.py media
~~~

The script records compositor timestamps and adds a visible mouse pointer. The assembly normalizes the first frame if Chromium changed scale. Review every take before use. Replies and latency vary. Recheck assertions, cue timing, screenshots, aggregate metrics and claims before rebuilding the PDF or commentary. The recording uses six model turns. The technical video needs no further inference. Use node tools/preview.js with the guided stack for separate desktop and mobile QA.

Reference main take · first submission at 2.4 s, 24 cues, 80.64 s, H.264, 1920 × 1080, 30 fps, AAC 48 kHz, −16.4 LUFS. Both video streams decoded to 2,419 frames. The English PDF has eight selectable pages. See [review steps](reviewer-guide.md).
