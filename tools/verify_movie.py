"""Local, offline inspection. Decode complete streams and sample both editions."""
import av,sys,subprocess,re,json
from pathlib import Path
from PIL import Image,ImageDraw
import imageio_ffmpeg
base,out=[Path(i).resolve() for i in sys.argv[1:]]
cues=json.loads((base/'timeline.json').read_text())
for i,c in enumerate(cues):
    assert len(c['text'].splitlines())<=2 and c['start']<c['end'] and (i==0 or c['start']>cues[i-1]['end']+.12)
for file in out.glob('*Reworkio*.mp4'):
    edition='clean' if 'Clean' in file.name else 'sub'
    with av.open(str(file)) as a:
        v=a.streams.video[0]
        audio=a.streams.audio[0]
        print(edition,v.codec_context.name,v.width,v.height,v.average_rate,a.duration/1e6,audio.codec_context.name,audio.rate)
        assert (v.width,v.height,v.average_rate,v.codec_context.name,audio.codec_context.name)==(1920,1080,30,'h264','aac')
        assert 75<=a.duration/1e6<=85
        assert abs(float(audio.duration*audio.time_base-v.duration*v.time_base))<.08
        target=[1,10,17,20.5,25,28,33.8,37,42,47,51,55,59,62,66,69,74,77]
        strip=Image.new('RGB',(3*480,6*270))
        n=0
        for k,frame in enumerate(a.decode(video=0)):
            if n<len(target) and frame.time>=target[n]:
                im=frame.to_image()
                if n in (5,9,17):im.save(base/f'{edition}{n}.png')
                im=im.resize((480,270))
                ImageDraw.Draw(im).text((6,4),str(target[n]),fill='white')
                strip.paste(im,(n%3*480,n//3*270))
                n+=1
        assert n==len(target)
        strip.save(base/(edition+'-strip.png'))
        print('frames',k+1)
    ff=imageio_ffmpeg.get_ffmpeg_exe()
    result=subprocess.run([ff,'-i',str(file),'-af','ebur128=peak=true','-f','null','-'],capture_output=True)
    assert result.returncode==0
    print(result.stderr.decode(errors='ignore').split('Summary:')[-1][-490:])
