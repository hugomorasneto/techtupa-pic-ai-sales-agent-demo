"""Render captioned and clean H.264 video from Chromium frame timestamps."""
import json,os,shutil,subprocess,sys,wave
from pathlib import Path
import imageio_ffmpeg
base,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
out.mkdir(exist_ok=True,parents=True)
os.chdir(base)
ff=imageio_ffmpeg.get_ffmpeg_exe()
frames=json.loads(Path('capture.json').read_text())
cues=json.loads(Path('timeline.json').read_text())
with wave.open('voice.wav') as w:
    duration=w.getnframes()/w.getframerate()
assert 75<duration<85 and abs(frames[-1]['t']-duration)<6
# Chromium can emit a device-scale frame before the CSS-size stream.
from PIL import Image
from collections import Counter
sizes=[Image.open(f['frame']).size for f in frames]
size=Counter(sizes).most_common(1)[0][0]
for idx,shape in enumerate(sizes):
    if shape!=size:
        target=f'frames/norm-{idx}.jpg'
        subprocess.run([ff,'-loglevel','error','-y','-i',frames[idx]['frame'],'-vf',f'scale={size[0]}:{size[1]}','-q:v','1',target],check=True)
        frames[idx]['frame']=target
with open('take.ffconcat','w',encoding='ascii') as f:
    print('ffconcat version 1.0',file=f)
    for i,r in enumerate(frames):
        delta=(frames[i+1]['t'] if i+1<len(frames) else duration+.15)-r['t']
        assert delta>=0
        print("file "+r['frame']+"\noption framerate 60\nduration %.6f"%delta,file=f)
    print("file "+frames[-1]['frame']+"\noption framerate 60",file=f)
def timestamp(t):
    cs=round(t*100)
    return f"0:{cs//6000:02d}:{cs//100%60:02d}.{cs%100:02d}"
with open('english.ass','w',encoding='utf-8') as f:
    print("""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Segoe UI,44,&H00FFFFFF,&H00FFFFFF,&H00100A04,&H00000000,-1,0,0,0,100,100,0,0,1,1,0,2,90,90,29,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text""",file=f)
    for cue in cues:
        text=cue['text'].replace('\n',r'\N')
        assert text.count(r'\N')<=1
        print(f"Dialogue: 0,{timestamp(cue['start'])},{timestamp(cue['end']+.12)},Default,,0,0,0,,{text}",file=f)
title='Tech-Tupa-PIC-Astrid-Live-AI-Reworkio-EN-V3'
args=[ff,'-loglevel','error','-y','-f','concat','-safe','0','-i','take.ffconcat','-i','voice.wav','-filter_complex',
      '[0:v]fps=30,scale=1584:960:flags=lanczos,setsar=1,pad=1920:1080:168:0:color=0x070E1B,split=2[a][b];[a]ass=english.ass[captioned];[b]null[clean];[1:a]loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000,asplit=2[en1][en2]']
for i,variant in enumerate(['captioned','clean'],1):
    file=out/(title+('' if i==1 else '-Clean')+'.mp4')
    args+=['-map','['+variant+']','-map',f'[en{i}]','-t',str(duration),'-fps_mode','cfr','-r','30','-c:v','libx264','-preset','veryfast','-crf','15','-threads','4','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',str(file)]
subprocess.run(args,check=True)
for f in ['Narration.vtt','Narration.srt','Transcript.txt']:
    shutil.copyfile(f,out/f)
print('Rendered',duration,'seconds per edition')
