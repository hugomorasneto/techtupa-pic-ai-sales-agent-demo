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
file=out/'Tech-Tupa-PIC-Astrid-Technical-Proof-EN-V3.pdf'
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
    c.drawImage('docs/screenshots/'+n+'.png',x,H-y-w*.6057,width=w,height=w*.6057)
def page(i,tag,title,desc):
    box(0,0,W,H,white)
    box(0,0,W,51,ink)
    c.drawImage('work/mark.png',37,H-45,39,39)
    text(82,32,'Tech Tupã  /  PIC',13,white,'Bold')
    cap(398,31,'Technical proof    /    0'+str(i)+' — 09',gold)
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
page(2,'02    /    Live AI agent','A question before a search','The request specifies three meal delivery businesses. A live GPT-5.4 mini model calls a search tool. The server requires a location before returning any listings.')
row(211,['01   Request|Type and quantity','02   Clarification|Two cities in RS','03   Tool result|Two qualify, one waits'])
image('scope',290)
entry(641,'01','What carries over','The second message adds the cities and a preference for weekly packages. The search retains the first message’s business type and limit.')
entry(710,'02','Who decides','The model can request evidence and explain a match. Only the operator can record interest. The server validates a draft and has no sending tool.')
finish()
page(3,'03    /    Architecture','Where decisions happen','GitHub Pages sends a request to a Deno Edge Function. The model requests tools. Server rules determine what the reviewer sees and what reaches Supabase Cloud.')
cap(46,227,'A    /    Request and tool loop')
row(246,['English workspace|Message and revision','Edge Function|Session and budget','OpenAI Responses|Strict tool arguments'])
row(320,['Validated tool call|Bounded inputs','Domain rules|CRM and current offer','Model receives result|Structured response'])
para(46,402,'The handler limits the conversation context and sends only the synthetic scenario. A request can use four tools. Model output cannot authorize a price change, contact a customer or execute SQL.')
cap(46,473,'B    /    Persistence')
row(492,['Versioned write|Session and action','PostgREST RPC|Lock and validate','Private tables|CRM and proposal'])
para(46,574,'The server records actual usage and updates the visitor’s workspace. A stale revision rolls back the commercial write. Usage is retained even if the business update fails.')
box(46,648,520,104,'#efeffa',9)
text(62,674,'An independent evaluation edition',13,purple,'Bold')
para(62,697,'The private product uses structured interpretation. This demo adds a bounded function-calling loop. Its standalone guided build uses IndexedDB and a local parser. No production records or external CRM participate.',483,10.5)
finish()
page(4,'04    /    CRM and commercial workflow','One lead across the workflow','Green Table Kitchen already has lead L-104. Its account, sample email, menu evidence and activity log stay together when the reviewer simulates interest.')
image('crm',204)
entry(558,'01','Trace the handoff','Green Table keeps account A-104. Fresh Route Meals gets lead L-105. Harbor Lunch lacks a qualifying format and a verified contact, so it receives no lead.')
entry(631,'02','Check the offer','An explicit expression of interest allows Astrid to prepare a proposal. The offer comes from PostgreSQL and costs R$149 per month in this scenario.')
entry(704,'03','Repeat the request','The second request returns P-104 on L-104. Review the single creation event in the lead history. There is no way to send or publish the proposal.')
finish()
page(5,'05    /    Supabase implementation','A private workspace for each visitor','The Edge handler issues a random session credential. Only its digest reaches the database. A session expires after 24 hours. Reset clears its commercial records and keeps usage intact.')
row(220,['Session|Revision and history','Lead|Visitor and company','Draft|Lead, plan and price'])
row(296,['Limits|Daily and monthly','Reservation|Maximum allowance','Run receipt|Usage and tool events'])
entry(410,'01','Nine tables in pic_agents','Sessions, companies, leads, offers, drafts and separate policy and usage tables have row-level security. Browser roles have no direct access.')
entry(488,'02','One service-only RPC','The Edge handler authenticates the visitor. The RPC scopes each write to the digest. Service access bypasses RLS, so this check is essential.')
entry(566,'03','Prevent stale writes and duplicates','The transaction locks the session and checks the revision. Unique keys protect drafts. Composite foreign keys bind the lead, product, visitor and offer.')
entry(654,'04','Cloud isolation check','A stale write received 409. A fresh read recovered P-104. The second visitor had no drafts.')
finish()
page(6,'06    /    Technical evidence','What the run recorded','The screen below comes from the live recording. Agent Activity reports a real tool call, elapsed time, input and output tokens and cloud persistence.')
image('activity',205)
entry(550,'01','15 live evaluation turns and 6 recorded turns','The pilot used 27,118 input and 953 output tokens. Estimated pilot cost was US$0.024631. The public recording used six additional turns. See the usage report.')
entry(626,'02','All 22 evaluation checks passed','V2 first passed 12 of 16. The hosted V3 pilot passed all 16 plus six new cases. Seven requests stopped before inference. All eight tools ran across the other 15 cases.')
entry(703,'03','Reproducible checks','Run the Node, Deno, browser and SQL tests. Six concurrent requests competed for one remaining budget reservation. Exactly one succeeded.')
finish()
page(7,'07    /    Skills and authorship','What the evidence supports','Start with the observable result, then use the matching test or source file. The recording uses the public site, OpenAI and Supabase Cloud together.')
for i,(name,verdict,desc) in enumerate([
    ('AI Agents & Assistants','Live run','Real model responses, structured tool calls and bounded context. Server rules protect decisions that require operator input.'),
    ('CRM / ERP Integrations','Internal CRM','Evidence and contact flow into the existing lead, then into a draft. No third-party CRM or ERP is connected.'),
    ('System Integration','Demonstrated','The Edge handler, model, CRM and draft store exchange validated records. External transports are disabled.'),
    ('Supabase','Cloud verified','Nine private tables, a service-only RPC and a deployed Edge Function. Usage is independent of reset.')]):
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
page(8,'08    /    Reviewer guide','Verify the draft yourself','Try the public demo with fictional data. No login or API key required.')
text(46,196,'Open the public demo',11,purple,'Bold')
c.linkURL('https://hugomorasneto.github.io/techtupa-pic-ai-sales-agent-demo/',(46,H-199,178,H-182),relative=0)
text(225,196,'Inspect the source on GitHub',11,purple,'Bold')
c.linkURL('https://github.com/hugomorasneto/techtupa-pic-ai-sales-agent-demo',(225,H-199,402,H-182),relative=0)
image('proposal',211)
entry(560,'01','00:02–00:33    Request and qualify','Submit both examples. In guided mode also choose Qualify saved sample. Check the weekly kits, frozen bundles and the exception for Harbor Lunch.')
entry(628,'02','00:34–00:58    Inspect the CRM','Open Green Table Kitchen, review the unsent email and simulate interest. The history records the fictional outcome on L-104.')
entry(696,'03','00:59–01:20    Reopen and reload','Submit the example proposal request twice. Check P-104 on L-104, reload and use Reset demo. The public site stores the draft in Supabase Cloud.')
finish()
page(9,'09    /    Security and cost controls','How spending stays bounded','A request must pass domain, session and quota checks before an atomic reservation. Usage is recorded independently of the proposal write.')
row(220,['Reserve|US$0.075 per turn','Measure|Input and output','Reconcile|Hold unknown costs'])
entry(331,'01','Public limits','US$0.50 per day and US$3 per month. Up to 12 turns per visitor and 30 per network in 24 hours. One active turn per session and three overall.')
entry(414,'02','Bounded execution','A turn permits 240 characters, five model calls, four tools and 400 output tokens per call. If live access is unavailable, the guided workflow remains free.')
entry(497,'03','Reproducible tests','36 Node tests, 2 Deno tests, 55 SQL checks and 10 browser scenarios. CI also runs a guided database integration. The paid pilot is separate.')
cap(46,593,'Review the public evidence')
repo='https://github.com/hugomorasneto/techtupa-pic-ai-sales-agent-demo'
for j,(label,path) in enumerate([('GitHub Actions   /   deployment 49236539266','/actions/runs/49236539266'),('Release   /   v3.0.0','/releases/tag/v3.0.0'),('Source   /   tool contracts and execution','/blob/v3.0.0/supabase/functions/astrid/agent.js'),('Evidence   /   evaluation by request','/blob/v3.0.0/docs/evaluation.md'),('Usage report   /   reservations, tokens and cost','/blob/v3.0.0/docs/cost-controls.md')]):
    y=621+j*29
    text(46,y,label,11,purple,'Bold')
    c.linkURL(repo+path,(46,H-y-5,370,H-y+13),relative=0)
finish()
c.save()
pages=PdfReader(file).pages
assert len(pages)==9
for page in pages:
    assert len(page.extract_text())>420
subprocess.run(['pdftoppm','-png','-scale-to','810',str(file),'work/page'],check=True)
print('Nine pages rendered and extracted')
