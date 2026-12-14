"""Produce the selectable English proof and check text extraction."""
import sys,subprocess
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
from fontTools.ttLib import TTFont as Source
from fontTools.varLib.instancer import instantiateVariableFont
from pypdf import PdfReader

out=Path(sys.argv[1]).resolve()
for name,weight in [('Book',450),('Bold',730)]:
    font=instantiateVariableFont(Source('dist/inter.woff2'),{'wght':weight})
    for n in font['name'].names:
        if n.nameID in (1,4,6):n.string=('Inter-'+name).encode(n.getEncoding())
    font.flavor=None
    dest='work/'+name+'.ttf'
    font.save(dest)
    pdfmetrics.registerFont(TTFont(name,dest))
file=out/'Tech-Tupa-PIC-AI-Sales-Agent-Technical-Proof-EN.pdf'
W,H=612,828
c=Canvas(str(file),pagesize=(W,H))
c.setTitle('Tech Tupã PIC | AI Sales Agent')
c.setAuthor('Tech Tupã')
ink='#0b1426'
muted='#455675'
purple='#6037a4'
gold='#f1d184'
white='#ffffff'
def box(x,y,w,h,color,r=0):
    c.setFillColor(color)
    c.roundRect(x,H-y-h,w,h,r,stroke=0,fill=1)
def text(x,y,s,sz=11,col=ink,f='Book',width=None):
    c.setFillColor(col)
    c.setFont(f,sz)
    assert pdfmetrics.stringWidth(s,f,sz)<=(width or W-x-24),s
    c.drawString(x,H-y,s)
def para(x,y,s,w=518,sz=11,col=muted,step=16):
    for line in simpleSplit(s,'Book',sz,w):
        text(x,y,line,sz,col)
        y+=step
    return y
def cap(x,y,s,col=purple):
    text(x,y,s.upper(),9,col,'Bold')
def image(n,y,w=520,x=46):
    c.drawImage('docs/screenshots/'+n+'.png',x,H-y-w*.625,width=w,height=w*.625)
def page(i,tag,title,desc):
    box(0,0,W,H,white)
    box(0,0,W,51,ink)
    c.drawImage('work/mark.png',37,H-45,39,39)
    text(82,32,'Tech Tupã  /  PIC',13,white,'Bold')
    cap(398,31,'Technical proof    /    0'+str(i)+' — 06',gold)
    cap(46,94,tag)
    text(45,133,title,27,ink,'Bold')
    assert para(46,162,desc,518,12,muted,17)<228
    box(46,777,520,1,'#d8dfed')
    text(46,800,'Hugo Moraes Neto    /    Commercial Intelligence Platform',9,muted)
    text(450,800,'Synthetic data   ·   EN',9,purple,'Bold')
def entry(y,num,head,body):
    text(46,y,num,11,purple,'Bold')
    text(91,y,head,13,ink,'Bold')
    end=para(91,y+21,body,466,10.8,muted,15)
    return end
def row(y,items):
    for i,s in enumerate(items):
        x=46+181*i
        box(x,y,158,57,ink if i!=1 else '#392869',7)
        for j,t in enumerate(s.split('|')):
            text(x+12,y+22+17*j,t,10.5,white if j==0 else '#cfdaf1','Bold' if j==0 else 'Book',136)
        if i!=2:
            c.setStrokeColor(purple)
            c.setLineWidth(1.4)
            for a,b,d,e in [(161,29,177,29),(173,25,177,29),(173,33,177,29)]:
                c.line(x+a,H-y-b,x+d,H-y-e)
def finish():
    c.showPage()
page(1,'01    /    Product overview','AI Sales Agent','A sales team needs to know which suppliers take advance orders, who to contact and which offer belongs to each buyer. Astrid keeps that work tied to one CRM lead.')
image('qualification',214)
text(46,563,'The saved sample yields two qualified leads and one case for review.',10,muted)
text(46,607,'From lead qualification to a commercial proposal',18,ink,'Bold')
para(46,636,'The reviewer checks the evidence, records a fictional conversation and asks for a proposal. The same draft opens on a second request. No external communication takes place.')
box(46,701,520,55,'#f0ecfa',7)
text(61,724,'Hugo Moraes Neto',13,purple,'Bold')
text(61,742,'Product leadership and workflow design  /  Tech Tupã',10,ink)
finish()
page(2,'02    /    Agent workflow','What Astrid remembers','The operator asks for three meal delivery businesses. A local adapter simulates the AI provider. It returns structured fields for validation before any business action.')
row(211,['01   Request|Type and quantity','02   Clarification|Two cities in RS','03   Human choice|Use the saved sample'])
image('scope',290)
entry(650,'01','A city change keeps the original request','Try “Only Canoas” before qualification. The limit stays at three. Two sample companies are in Canoas, so the result contains only those two.')
entry(720,'02','Rules decide eligibility','A meal offering, attributable menu evidence, a qualifying sales format and a verified sample contact are required. Missing evidence goes to review.')
finish()
page(3,'03    /    Architecture','Where decisions happen','The browser edition runs on its own. A second, isolated exercise tests the database contract. You can inspect each boundary independently.')
cap(46,227,'A    /    Interactive browser edition')
row(246,['Conversation|English fixture adapter','Contract validation|Known fields and scope','Operator|Confirm saved sample'])
row(320,['Qualification|Evidence and contact','Built-in CRM|Lead and outcome','Draft recovery|Lead and current plan'])
para(46,401,'IndexedDB saves the record and conversation together. Each write checks the version read by the operator. A stale tab receives a conflict and reloads the current record.')
cap(46,473,'B    /    Local Supabase exercise')
row(492,['Authenticated subject|Test claim in Postgres','proof_step RPC|Locked lead and offer','Private rows|RLS and unique draft'])
para(46,574,'An isolated Supabase Postgres container verifies row visibility, restricted writes and concurrent requests. A Deno handler tests the interpretation contract separately. The browser never connects to this database.')
box(46,648,520,104,'#efeffa',9)
text(62,674,'Original PIC boundary',13,purple,'Bold')
para(62,697,'The original Edge Function can call a configured AI model. Server-side rules govern permissions, research budgets and commercial changes. Research and outreach require additional controls. The demo has no live transport.',483,10.5)
finish()
page(4,'04    /    Technical evidence','One lead across the workflow','Green Table Kitchen already has lead L-104. Its account, sample email, menu evidence and activity log stay together when the reviewer simulates interest.')
image('crm',204)
entry(565,'01','Trace the handoff','In src/domain.js, handle links the saved result to account A-104. The second qualified company creates L-105. The review case receives no lead.')
entry(638,'02','Trace the write','In the SQL exercise, proof.leads joins the agent and product. A composite foreign key keeps each proposal within its visitor, company and product.')
entry(709,'03','Repeat the request','Six independent database clients requested a draft concurrently. They returned one ID, with one persisted row for the current offer.')
finish()
page(5,'05    /    Skills and authorship','What the evidence supports','Start with the observable result, then use the matching test or source file. The recording demonstrates the browser journey. Database evidence is separate.')
for i,(name,verdict,desc) in enumerate([
    ('AI Agents & Assistants','Partial','Provider contract, clarification, capability checks and context. No live inference is demonstrated.'),
    ('CRM / ERP Integrations','Internal CRM','Evidence and contact flow into the existing lead, then into a draft. No third-party CRM or ERP is connected.'),
    ('System Integration','Demonstrated','The parser, domain rules, CRM and draft store exchange validated records. External transports are disabled.'),
    ('Supabase','Demonstrated locally','Fourteen pgTAP checks, a six-client race and two Deno tests. No hosted instance or live authentication flow.')]):
    y=212+78*i
    box(46,y,520,1,'#dddfea')
    text(46,y+22,name,12,ink,'Bold')
    text(410,y+22,verdict,10,purple,'Bold')
    para(46,y+42,desc,511,10.6,muted,15)
text(46,557,'Hugo Moraes Neto’s contribution',17,ink,'Bold')
para(46,583,'Hugo led product design and contributed to agent conversations, saved research selection and the team queue. Private project history records those changes in November 2026. AI-assisted implementation is part of the work, including this standalone reconstruction. The public portfolio documents Hugo’s role and shows Eduardo and Astrid.',518,11,muted,17)
url='https://techtupa.com.br/en/projects/'
text(46,694,'View the Tech Tupã portfolio  /  techtupa.com.br/en/projects/',11,purple,'Bold')
c.linkURL(url,(46,H-702,440,H-679),relative=0)
para(46,727,'The original repository is private. The public case establishes context. It does not independently authenticate each private commit.',518,10.5)
finish()
page(6,'06    /    Reviewer guide','Verify the draft yourself','Start the local edition with npm ci, npm run build and npm start. Open the loopback URL shown in the terminal. No account is required.')
image('proposal',200)
entry(560,'01','00:14–00:45    Request and qualify','Submit both suggested messages. Choose Qualify saved sample. Check the weekly kits, frozen bundles and the exception for Harbor Lunch.')
entry(628,'02','00:45–01:04    Inspect the CRM','Open Green Table Kitchen, review the unsent email and simulate interest. The history records the fictional outcome on L-104.')
entry(696,'03','01:04–01:19    Reopen and reload','Submit the example proposal request twice. Check P-104 on L-104, reload and use Reset demo. Public demo, source and video links await approval.')
finish()
c.save()
pages=PdfReader(file).pages
assert len(pages)==6
for page in pages:
    assert len(page.extract_text())>420
subprocess.run(['pdftoppm','-png','-scale-to','810',str(file),'work/page'],check=True)
print('Six pages rendered and extracted')
