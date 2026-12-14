"""Render local Kokoro narration. Usage: python tools/voice.py MODEL_DIR OUTPUT_DIR."""
from pathlib import Path
import json,sys,wave
import numpy as np
from kokoro_onnx import Kokoro
import onnxruntime

# Each line break is a semantic subtitle break. Each cue is synthesized separately.
script="""This is Tech Tupã’s|Commercial Intelligence Platform.
Hugo Moraes Neto led the product work.
Here’s how Astrid helps a sales team|prepare a proposal.
The companies are fictional,|and the AI provider is simulated.
We’ll look for three meal delivery businesses|that could use online ordering.
One detail is missing.
Astrid asks which cities to include.
We’ll choose Canoas and Gravataí|in southern Brazil.
The request still includes the business type|and the same number of prospects.
We can now check a saved sample.
Two businesses qualify.
Green Table Kitchen advertises weekly meal kits|and lists a contact address.
Harbor Lunch needs review.|There’s no evidence of scheduled orders.
Let’s open Green Table in the built-in CRM.
Here’s the existing lead,|along with its source and activity history.
We can review the first email|without sending anything.
Let’s simulate a conversation|where the buyer asks for a proposal.
That outcome appears on the same lead.
Now we can ask Astrid for a draft.
The system checks the lead|and selects the current offer.
Here are the monthly price, the terms,|and the original lead reference.
Ask again, and the same draft opens.
It stays here for human review.|Nothing goes out to the customer."""
models,base=map(Path,sys.argv[1:])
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
    words=line.replace('|',' ').replace('Tech Tupã','Tech Too Pah').replace('Hugo Moraes Neto','Oogo Morais Netto').replace('CRM','C R M').replace('Gravataí','Grah vah tah EE').replace('Canoas','Kah NO ahs').replace('AI','A I')
    if n==8:
        words='wɪl tʃˈuːz kɑːnˈoʊɑs ænd ɡɹævɑːtɑːˈiː ɪn sˈʌðɚn bɹɐzˈɪl.'
    a,sr=tts.create(words,voice='af_heart',speed=1.02,is_phonemes=n==8)
    assert sr==24000 and np.isfinite(a).all()
    ix=np.where(np.abs(a)>.003)[0]
    a=a[max(0,ix[0]-1800):ix[-1]+2400]
    a[:140]*=np.linspace(0,1,140)
    a[-140:]*=np.linspace(1,0,140)
    start=sum(map(len,chunks))/sr
    end=start+len(a)/sr
    pause=max(.38,26.866-end) if n==8 else (.38 if n!=23 else 1.1)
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
