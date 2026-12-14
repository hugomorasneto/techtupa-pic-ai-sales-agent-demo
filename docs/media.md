# V3 review media

The English film records [the deployed page](https://hugomorasneto.github.io/techtupa-pic-ai-sales-agent-demo/) at revision 4a1be49, with real provider responses and hosted storage. The [recording tool](../tools/record.js) captures Chromium compositor timestamps, adds a visible mouse pointer and restricts network destinations. The capture context allows cursor styling. Public checks run separately with normal CSP enforcement. No generated interface replies or latency acceleration. The technical film uses the recorded screens, selected code and verified results.

Narration is local synthetic Kokoro af_heart. It does not reproduce Hugo’s voice. The public PDF and [reviewer guide](reviewer-guide.md) index the take. The review package includes both editions, narration, captions, covers and a technical walkthrough.

Use Node 24, Chromium, Python 3.12, Windows fonts, Poppler and [the pinned packages](../tools/requirements.txt). Provide local Kokoro model files. Only run the recording after explicit financial approval. It requests six paid turns. Use an empty capture directory. Recheck timing, metrics and content on every new take.

~~~sh
npm run build
python tools/voice.py MODEL_DIR work/v3
node tools/record.js work/v3 --authorized
python tools/assemble.py work/v3 media
python tools/verify_movie.py work/v3 media
node tools/covers.js media
python tools/proof.py media
python tools/voice.py MODEL_DIR work/technical tools/walkthrough.txt
node tools/technical.js
python tools/technical.py media
~~~
