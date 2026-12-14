"""Render local Kokoro narration. Usage: python tools/voice.py MODEL_DIR OUTPUT_DIR."""
from pathlib import Path
import json,sys,wave
import numpy as np
from kokoro_onnx import Kokoro
import onnxruntime

# Each line break is a semantic subtitle break. Each cue is synthesized separately.
script="""Let’s ask Astrid for three meal delivery|businesses that could use online ordering.
A live OpenAI model interprets the request.
The businesses are fictional.
One detail is missing.
Astrid asks which cities to include.
We’ll choose Canoas and Gravataí|in southern Brazil.
We’ll also give priority|to weekly meal packages.
Astrid keeps the original limit|of three businesses.
A search tool checks the saved listings.
Two businesses qualify.
Harbor Lunch needs a closer look.
Why did Green Table Kitchen qualify?
Astrid checks the evidence.
The menu lists weekly meal kits for preorder,|and the sample includes a verified contact.
Let’s ask for the company’s commercial history.
Here’s the same lead in the built-in CRM,|along with an unsent email.
We’ll simulate a buyer asking for a proposal.
That decision is recorded on the lead.
Now let’s request a draft.
The system checks the current offer|and saves the proposal in Supabase Cloud.
Notice the monthly price|and the link to the original lead.
Ask again, and the same draft opens.
Agent Activity shows the tool call.|A person reviews the terms.
Hugo Moraes Neto led this product at Tech Tupã."""
models,base=map(Path,sys.argv[1:3])
technical=len(sys.argv)>3
if technical:script=Path(sys.argv[3]).read_text(encoding='utf8').strip()
base.mkdir(exist_ok=True,parents=True)
onnxruntime.set_default_logger_severity(3)
tts=Kokoro(str(models/'kokoro-v1.0.fp16.onnx'),str(models/'voices-v1.0.bin'))
chunks=[np.zeros(7200,dtype=np.float32)]
cues=[]
def stamp(t):
    ms=round(t*1000)
    return f"00:{ms//60000:02d}:{ms//1000%60:02d}.{ms%1000:03d}"
srt=vtt=''
for n,line in enumerate(script.splitlines(),1):
    words=line.replace('|',' ').replace('Tech Tupã','Tech Too Pah').replace('Hugo Moraes Neto','Oogo Morais Netto').replace('CRM','C R M').replace('Gravataí','Grah vah tah EE').replace('Canoas','Kah NO ahs').replace('OpenAI','Open A I').replace('Supabase','Soopa base')
    if technical: words=words.replace('Deno','Dee No').replace('Postgres','Post Gress')
    if n==3 and technical: words='ði ˌɪntɚˈæktɪv ɹɪkˈɔɹdɪŋ jˈuːzɪz ə ɹˈiːəl ˈoʊpən ˌeɪ ˈaɪ mˈɑːdəl ænd ə sˈuːpəbˌeɪs klˈaʊd dˈeɪtəbˌeɪs.'
    if n==6 and not technical:
        words='wɪl tʃˈuːz kɑːnˈoʊɑs ænd ɡɹævɑːtɑːˈiː ɪn sˈʌðɚn bɹɐzˈɪl.'
    a,sr=tts.create(words,voice='af_heart',speed=1.02,is_phonemes=(n==6 and not technical) or (n==3 and technical))
    assert sr==24000 and np.isfinite(a).all()
    ix=np.where(np.abs(a)>.003)[0]
    a=a[max(0,ix[0]-1800):ix[-1]+2400]
    a[:140]*=np.linspace(0,1,140)
    a[-140:]*=np.linspace(1,0,140)
    start=sum(map(len,chunks))/sr
    end=start+len(a)/sr
    pause=(.56 if n!=len(script.splitlines()) else 1.1)
    chunks.extend([a,np.zeros(round(sr*pause),dtype=np.float32)])
    cue=f"{stamp(start)} --> {stamp(end+.12)}"
    caption=line.replace('|','\n')
    srt+=f"{n}\n{cue.replace('.',',')}\n{caption}\n\n"
    vtt+=f"{cue}\n{caption}\n\n"
    cues.append(dict(start=round(start,3),end=round(end,3),text=caption))
    print(n,round(start,2),round(end,2),line,flush=True)
track=np.concatenate(chunks)
with wave.open(str(base/'voice.wav'),'wb') as w:
    w.setparams((1,2,24000,0,'NONE',''))
    w.writeframes((track*(29000/np.max(np.abs(track)))).astype('<i2').tobytes())
for file,contents in [('timeline.json',json.dumps(cues,indent=2)),('Narration.srt',srt),('Narration.vtt','WEBVTT\n\n'+vtt),('Transcript.txt',script.replace('|',' '))]:
    (base/file).write_text(contents,encoding='utf-8')
print(len(track)/sr)
