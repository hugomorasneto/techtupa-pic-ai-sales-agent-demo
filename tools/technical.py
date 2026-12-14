import sys,json,wave,subprocess
from pathlib import Path
import imageio_ffmpeg
base=Path('work/technical')
out=Path(sys.argv[1])/'Tech-Tupa-PIC-Astrid-Technical-Walkthrough-EN-V2.mp4'
cues=json.loads((base/'timeline.json').read_text())
with wave.open(str(base/'voice.wav')) as w: duration=w.getnframes()/w.getframerate()
marks=[0]+[cues[i]['start'] for i in range(3,24,3)]+[duration+.1]
(base/'take.ffconcat').write_text('ffconcat version 1.0\n'+''.join(f'file shot{i}.png\nduration {marks[i+1]-marks[i]}\n' for i in range(8))+'file shot7.png\n')
ff=imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([ff,'-loglevel','error','-y','-f','concat','-safe','0','-i',str(base/'take.ffconcat'),'-i',str(base/'voice.wav'),'-vf','fps=30','-af','loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000','-t',str(duration),'-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf','16','-threads','5','-c:a','aac','-b:a','160k','-movflags','+faststart',str(out)],check=True)
import av
with av.open(str(out)) as f:
 v,a=f.streams.video[0],f.streams.audio[0]
 print(v.width,v.height,v.average_rate,v.codec_context.name,a.codec_context.name,f.duration/1e6)
 assert abs(float(a.duration*a.time_base-v.duration*v.time_base))<.08
 assert sum(1 for _ in f.decode(video=0))>4400
