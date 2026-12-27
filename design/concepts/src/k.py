import math, random
K=[]
def B(slug,title,fonts,css,body,note,w=1440,h=900): K.append(dict(slug=slug,title=title,fonts=fonts,css=css,body=body,note=note,w=w,h=h))
COL=["Ideas","Ready","Building","Review","Testing","Your call","Done"]; LIM=["","3 of 5","4 of 4","2 of 3","2 of 3","",""]
# column, project, title, who, detail, needs you
D=[(0,"Harbor","Shared trips","","",0),(0,"Lantern","Voice bookmarks","","",0),(0,"Kiln","Smaller model","","",0),(0,"Tern","Bird calls map","","",0),
(1,"Harbor","Harbor photos","Next for Codex","",0),(1,"Lantern","Dark theme","Next for Claude","",0),(1,"Tern","Label 200 clips","Next for agy","",0),
(2,"Harbor","Tide store","Codex, atlas","May it force a push?",1),(2,"Harbor","Age label","Claude, moss","6 min",0),(2,"Lantern","Page turn","Codex, atlas","4 tests fail",0),(2,"Tern","Call model","Claude, atlas","52 min",0),
(3,"Harbor","Map loader","OpenCode, pebble","11 min",0),(3,"Kiln","Clean data","OpenCode, atlas","3 min",0),
(4,"Harbor","Units","agy, quarry","Machine asleep",0),(4,"Lantern","Font size","agy, moss","9 of 12 pass",0),
(5,"Harbor","Tide alert","All checks pass","Merge it?",1),(5,"Kiln","Round 2","Worse than round 1","Stop or go on?",1),
(6,"Harbor","Tide files","Merged today","",0),(6,"Harbor","Places","Merged Tuesday","",0),(6,"Lantern","Reader","Merged Monday","",0),(6,"Kiln","Round 1","Closed Monday","",0)]
PR=["Harbor","Lantern","Kiln","Tern"]
# 21 Night Line Board
LC=dict(Harbor="#F0433A",Lantern="#3F7BFF",Kiln="#FFB000",Tern="#1FB36B")
rows=""
for p in PR:
    cells=""
    for c in range(7):
        cards="".join(f'<button class="c{" y" if n else ""}{" d" if c==6 else ""}{" i" if c==0 else ""}"><b>{t}</b>{f"<span>{x if n else w}</span>" if w else ""}</button>' for cc,pp,t,w,x,n in D if cc==c and pp==p)
        cells+=f'<div class="x">{cards or "<i></i>"}</div>'
    rows+=f'<div class="l" style="--c:{LC[p]}"><h2>{p}</h2>{cells}</div>'
B("Night-Line-Board","21 Night Line Board","Overpass:wght@400;600;700;800",
""".r{width:1440px;height:900px;background:#0E1D3F;color:#fff;font-family:Overpass,sans-serif;overflow:hidden;padding:26px 28px;position:relative}
.t{display:flex;justify-content:space-between;align-items:baseline;font-size:18px;padding-bottom:22px}.t b{font-size:24px;font-weight:800}
.hd,.l{display:grid;grid-template-columns:118px repeat(7,1fr);position:relative}.hd{height:50px;font-size:19px;font-weight:700}.hd div{text-align:center}.hd span{display:block;font-weight:400;font-size:15px;color:#B9C6EC}.hd .full{color:#FFD84A}
.l{height:179px;align-items:center}.l:before{content:"";position:absolute;left:284px;right:0;height:14px;background:var(--c);border-radius:7px;top:82px}.l:after{content:"";position:absolute;left:118px;width:166px;height:0;top:86px;border-top:6px dotted var(--c)}
h2{font-size:21px;margin:0;font-weight:800}.x{display:grid;gap:8px;padding:0 7px;position:relative;z-index:1;justify-items:center}.x i{width:18px;height:18px;border-radius:50%;background:#0E1D3F;border:4px solid #F4F7FF}
.c{width:100%;background:#F4F7FF;color:#0E1D3F;border-radius:8px;padding:11px 12px 9px;text-align:left;min-height:62px}.c b{display:block;font-size:17px;font-weight:700;line-height:1.2}.c span{font-size:15px;line-height:1.25;display:block}
.c.y{background:#FFD84A;outline:4px solid #0E1D3F}.c.d{background:var(--c);color:#0B1530;outline:4px solid #0E1D3F}.l:first-of-type .c.d{color:#0B1530}.c.i{background:#0E1D3F;color:#fff;border:2px solid var(--c);min-height:48px}
.v{position:absolute;left:1047px;width:187px;top:132px;bottom:26px;border:3px solid #FFD84A;border-radius:18px}""",
f'<div class="r"><div class="t"><b>Arbiter</b><span>3 stops need you. Building is full, so nothing new starts there.</span></div><div class="v"></div><div class="hd"><div></div>{"".join(f"""<div class="{"full" if i==2 else ""}">{c}<span>{LIM[i] or ("2 wait" if i==5 else "This week" if i==6 else "Not planned")}</span></div>""" for i,c in enumerate(COL))}</div>{rows}</div>',
"Swimlane kanban. Each project is a line, each column is a stage and cards ride the line to the right. Best at: many projects at once. Risk: ten projects need a scroll.")
# 22 Gatework Board
cols=""
for c in range(7):
    top=150+c*26; cs="".join(f'<button class="b{" y" if n else ""}"><b>{t}</b><span>{p}{(". "+x if n else ", "+w.split(",")[0]) if w and c not in(1,6) else ""}</span></button>' for cc,p,t,w,x,n in D if cc==c)
    cols+=f'<section style="padding-top:{top}px"><header><h2>{c+1 and COL[c]}</h2><em class="{"f" if c==2 else ""}">{ {0:"4 boats",1:"3 of 5",2:"4 of 4, full",3:"2 of 3",4:"2 of 3",5:"2 at your gate",6:"4 merged"}[c]}</em></header><div class="w{" me" if c==5 else ""}"><svg width="100%" height="14" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8q12-9 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0" fill="none" stroke="#8ED9DA" stroke-width="3"></path></svg>{cs}</div>{"" if c==6 else f"""<i class="g{" me" if c==5 else ""}" style="top:{top+34}px"></i>"""}</section>'
B("Gatework-Board","22 Gatework Board","Rubik:wght@400;500;600;700;800",
""".r{width:1440px;height:900px;background:#F7A58B;color:#4A1509;font-family:Rubik,sans-serif;overflow:hidden;position:relative}h1{position:absolute;left:36px;top:30px;margin:0;font-size:38px;line-height:1.1;letter-spacing:-.03em;font-weight:700;z-index:1}.s{position:absolute;right:36px;top:36px;width:560px;text-align:right;font-size:18px;line-height:1.45;margin:0;z-index:1}
.k{display:grid;grid-template-columns:repeat(7,1fr);height:900px}section{display:flex;flex-direction:column;position:relative}header{padding:0 8px 10px 30px}h2{font-size:21px;margin:0;font-weight:700}em{font-style:normal;font-size:16px}em.f{font-weight:700;color:#8A1C06}
.w{flex:1;background:#0E7C86;padding:4px 16px 0 10px;display:grid;gap:16px;align-content:start}.w svg{margin:0 -16px 4px -10px;width:calc(100% + 26px)}.w.me{background:#0A5F67}
.b{background:#FFF4EC;text-align:left;padding:12px 18px 14px;min-height:78px;clip-path:polygon(0 0,100% 0,100% 58%,91% 100%,9% 100%,0 58%)}.b b{display:block;font-size:17px;font-weight:700;line-height:1.2}.b span{display:block;font-size:14px;line-height:1.3;margin-top:3px;padding:0 6px}.b.y{background:#FFD85E}
.g{position:absolute;right:-7px;bottom:0;width:14px;background:#4A1509;z-index:2}.g:before{content:"";position:absolute;left:-15px;right:-15px;top:0;height:10px;border-radius:5px;background:#4A1509}.g.me,.g.me:before{background:#FFD85E}""",
f'<div class="r"><h1>All work flows down to Done</h1><p class="s">Gates open when the checks pass. A full lock lets nothing in. The yellow gate opens only for you.</p><div class="k">{cols}</div></div>',
"Kanban as a canal. A column limit is the size of a lock, and a gate is the check between two stages. Best at: showing why a card cannot move. Risk: it needs strong discipline to stay readable with fifty cards.")
# 23 The Pass Board
TC=dict(Harbor="#FFFFFF",Lantern="#FBE98B",Kiln="#F6C1C6",Tern="#BFE3D0")
cols=""
for c in range(7):
    cs="".join(f'<button class="k" style="background:{TC[p]};transform:rotate({[-1.1,.8,-.5,1.0][i%4]}deg)"><span class="h">{p}</span><b>{t}</b>{f"<span>{w}</span>" if w else ""}{f"""<strong>{x}</strong>""" if n else (f"<span>{x}</span>" if x else "")}</button>' for i,(cc,p,t,w,x,n) in enumerate([d for d in D if d[0]==c]))
    cols+=f'<section class="{"me" if c==5 else "dn" if c==6 else ""}"><header><b>{COL[c]}</b><span>{ {0:"4",1:"3 of 5",2:"4 of 4",3:"2 of 3",4:"2 of 3",5:"2",6:"4"}[c]}</span></header>{cs}</section>'
B("The-Pass-Board","23 The Pass Board","Overpass:wght@400;600;800;900&family=Overpass+Mono:wght@400;700",
""".r{width:1440px;height:900px;background:#C9D1D4;color:#15191B;font-family:Overpass,sans-serif;overflow:hidden;position:relative}.t{display:flex;justify-content:space-between;padding:22px 32px 0;font-size:18px;height:70px}.t b{font-size:23px;font-weight:900}
.g{display:grid;grid-template-columns:repeat(7,1fr);height:830px}section{padding:0 11px;border-right:2px solid #B2BDC1;display:grid;align-content:start;gap:16px}section.me{background:#E9EEEF}section.dn{background:#22292C;border:0}
header{margin:0 -11px -8px;height:50px;background:#75838A;background:#4E5A60;color:#fff;display:flex;justify-content:space-between;align-items:center;padding:3px 14px 0;font-size:19px;position:relative;z-index:0}header b{font-weight:800}.me header{background:#B3121B}
.k{position:relative;z-index:1;font-family:'Overpass Mono',monospace;text-align:left;padding:13px 13px 20px;font-size:14px;line-height:1.4;min-height:112px;box-shadow:0 8px 14px -8px rgba(30,40,45,.5);clip-path:polygon(0 0,100% 0,100% 95%,94% 100%,88% 95%,82% 100%,76% 95%,70% 100%,64% 95%,58% 100%,52% 95%,46% 100%,40% 95%,34% 100%,28% 95%,22% 100%,16% 95%,10% 100%,4% 95%,0 100%)}
.k b{display:block;font-size:17px;line-height:1.25;margin:5px 0}.k span{display:block}.k .h{border-bottom:2px dashed #15191B;padding-bottom:5px}.k strong{display:block;color:#A30F18;font-size:15px;line-height:1.3;margin-top:3px}""",
f'<div class="r"><div class="t"><b>Arbiter</b><span>White is Harbor, yellow is Lantern, pink is Kiln, green is Tern.</span></div><div class="g">{cols}</div></div>',
"Kitchen tickets on a rail for each stage. Paper color shows the project, and red ink shows what needs you. Best at: a dense board that still has character. Risk: small text on tickets.")
# 24 Daybreak Board
SK=[("#1C1A48","#2F2C68","#F1EEFF"),("#38296F","#4E3D8C","#F5EFFF"),("#643784","#7B4C9C","#FFF1FB"),("#963F7C","#7D2F66","#FFF1F4"),("#D9656F","#F6A4A0","#3A0A1C"),("#F6975B","#FFE3BF","#3C1503"),("#FFD27A","#FFE8B8","#3C2503")]
cols=""
for c,(bg,cb,ink) in enumerate(SK):
    cs="".join(f'<button class="c{" y" if n else ""}" style="{"" if n else f"background:{cb}"}"><span>{p}</span><b>{t}</b>{f"<span>{w}</span>" if w else ""}{f"<strong>{x}</strong>" if n else ""}</button>' for cc,p,t,w,x,n in D if cc==c)
    cols+=f'<section style="background:{bg};color:{ink}"><h2>{COL[c]}</h2><em>{ {0:"4 ideas",1:"3 of 5",2:"4 of 4, full",3:"2 of 3",4:"2 of 3",5:"2 wait",6:"4 this week"}[c]}</em>{cs}</section>'
dcss=""".c{text-align:left;border-radius:14px;padding:14px 15px;min-height:96px;color:inherit}.c b{display:block;font-size:19px;line-height:1.18;margin:3px 0 4px;font-weight:700}.c span{display:block;font-size:15px;line-height:1.35}.c.y{background:#FFF8E6;color:#3C1503}.c strong{display:block;margin-top:8px;font-size:16px;line-height:1.25;font-weight:700;color:#A32A12}"""
B("Daybreak-Board","24 Daybreak Board","Onest:wght@400;500;600;700;800",
""".r{width:1440px;height:900px;font-family:Onest,sans-serif;overflow:hidden;position:relative;display:grid;grid-template-columns:repeat(7,1fr)}section{padding:84px 12px 0;display:grid;gap:12px;align-content:start;position:relative}h2{font-size:27px;letter-spacing:-.03em;margin:0;padding:0 6px;font-weight:700}em{font-style:normal;font-size:16px;padding:0 6px;margin:-10px 0 8px}
.n{position:absolute;left:18px;right:18px;top:24px;display:flex;justify-content:space-between;font-size:18px;color:#F1EEFF;z-index:2;font-weight:700}.n span:last-child{color:#3C2503}.sun{position:absolute;right:-60px;bottom:-190px;width:480px;height:480px;border-radius:50%;background:#FFF3CF}section .c{z-index:1}"""+dcss,
f'<div class="r">{cols}<div class="sun"></div><div class="n"><span>Arbiter</span><span>3 cards need you</span></div></div>',
"Work moves from night to morning. The color tells you the stage before you read a word. Best at: beauty with a plain, familiar kanban. Risk: strong color all day needs a calmer second theme.")
me="".join(f'<article><span>{p}</span><h2>{t}</h2><p>{w}</p><div><button class="g">{a}</button><button>{b}</button></div></article>' for p,t,w,a,b in [("Harbor","Tide alert","All checks pass. One message, 30 minutes before the tide.","Merge","Send back"),("Kiln","Round 2","Worse than round 1. One more round uses most of tonight’s quota.","Stop","Go on"),("Harbor","Tide store","Still in Building. Codex asks to force a push to its own branch.","Allow once","Deny")])
B("Daybreak-Phone","24 Daybreak, phone","Onest:wght@400;500;600;700;800",
""".r{width:390px;height:844px;background:#F6975B;color:#3C1503;font-family:Onest,sans-serif;overflow:hidden;position:relative}.b{display:grid;grid-template-columns:repeat(7,1fr);height:104px}.b button{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding-bottom:12px;font-weight:700;font-size:19px}.b .on{grid-column:span 1;outline:0;box-shadow:inset 0 -5px 0 #3C1503}
h1{font-size:40px;letter-spacing:-.035em;margin:20px 20px 2px;line-height:1}.r>p{margin:0 20px 16px;font-size:17px}article{background:#FFF8E6;border-radius:18px;margin:0 16px 12px;padding:16px 18px}article span{font-size:15px}h2{font-size:23px;margin:1px 0 4px;letter-spacing:-.02em}article p{margin:0 0 13px;font-size:16px;line-height:1.38}article div{display:grid;grid-template-columns:1fr 1fr;gap:10px}article button{height:46px;border-radius:23px;font-weight:700;font-size:17px;border:2px solid #3C1503}article .g{background:#3C1503;color:#FFF8E6}""",
f'<div class="r"><nav class="b" aria-label="Stages">{"".join(f"""<button class="{"on" if i==5 else ""}" style="background:{SK[i][0]};color:{SK[i][2]}" aria-label="{COL[i]}">{[4,3,4,2,2,2,4][i]}</button>""" for i in range(7))}</nav><h1>Your call</h1><p>2 cards here, and 1 that waits in Building</p>{me}</div>',
"The same board on the phone. The sky at the top is all seven columns with their counts. Tap or swipe to change column.",390,844)
# 25 Quilt Board
QP=dict(Harbor=("#D8352A","#F3B61F","#fff"),Lantern=("#2743A6","#8CC5E8","#fff"),Kiln=("#5B1E5E","#F08DB6","#fff"),Tern=("#0C6B53","#F6D8A8","#fff"))
def strip(p,v=0):
    a,b,_=QP[p]; o=f'<svg width="100%" height="34" viewBox="0 0 170 34" preserveAspectRatio="none" aria-hidden="true" style="display:block"><rect width="170" height="34" fill="{a}"></rect>'
    for i in range(5):
        x=i*34; o+={"Harbor":f'<path d="M{x} 0h34L{x} 34z" fill="{b}"></path>',"Lantern":f'<path d="M{x+17} 2l15 15-15 15-15-15z" fill="{b}"></path>',"Kiln":f'<path d="M{x} 0h17v17h17v17H{x+17}V17H{x}z" fill="{b}"></path>',"Tern":f'<path d="M{x} 34l17-34 17 34z" fill="{b}"></path>'}[p]
    return o+'</svg>'
def patch(x,y,p,s=42):
    a,b,_=QP[p]; o=f'<rect x="{x}" y="{y}" width="{s}" height="{s}" fill="{a}"></rect>'
    o+={"Harbor":f'<path d="M{x} {y}h{s}L{x} {y+s}z" fill="{b}"></path>',"Lantern":f'<path d="M{x+s/2} {y+3}l{s/2-3} {s/2-3}-{s/2-3} {s/2-3}-{s/2-3}-{s/2-3}z" fill="{b}"></path>',"Kiln":f'<path d="M{x} {y}h{s/2}v{s}h{s/2}v-{s/2}h-{s}z" fill="{b}"></path>',"Tern":f'<path d="M{x} {y+s}l{s/2}-{s} {s/2} {s}z" fill="{b}"></path>'}[p]
    return o+f'<rect x="{x+3}" y="{y+3}" width="{s-6}" height="{s-6}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-dasharray="4 3"></rect>'
random.seed(7); seq=[random.choices(PR,[5,3,3,1])[0] for _ in range(60)]
q='<svg width="168" height="630" viewBox="0 0 168 630" role="img" aria-label="Quilt of 60 finished tasks" style="display:block;margin:0 auto">'+"".join(patch((i%4)*42,(i//4)*42,p) for i,p in enumerate(seq))+'</svg>'
cols=""
for c in range(6):
    cs="".join(f'<button class="p{" y" if n else ""}{" i" if c==0 else ""}">{strip(p)}<span class="z"><b>{t}</b><span>{p}{", "+w.split(",")[0] if w and c in(2,3,4) else ""}</span>{f"<strong>{x}</strong>" if n else ""}</span></button>' for cc,p,t,w,x,n in D if cc==c)
    cols+=f'<section><h2>{["Cut later","Cut","Sewing","Checking","Washing","Your call"][c]}</h2><em>{["Ideas, 4","Ready, 3 of 5","Building, 4 of 4","Review, 2 of 3","Testing, 2 of 3","2 wait"][c]}</em>{cs}</section>'
B("Quilt-Board","25 Quilt Board","Reddit+Sans:wght@400;500;600;700;800",
""".r{width:1440px;height:900px;background:#1D5A66;color:#EAF6F6;font-family:'Reddit Sans',sans-serif;overflow:hidden;padding:24px 26px}.t{display:flex;justify-content:space-between;font-size:18px;height:54px}.t b{font-size:23px;font-weight:800}
.g{display:grid;grid-template-columns:repeat(6,1fr) 196px;gap:16px}section{display:grid;gap:14px;align-content:start}h2{font-size:22px;margin:0;font-weight:700}em{font-style:normal;font-size:16px;margin:-12px 0 4px;color:#CFE6E8}
.p{background:#F7F3EA;color:#1C2B33;text-align:left;outline:2px dashed #fff;outline-offset:-5px;overflow:hidden}.p .z{display:block;padding:10px 14px 14px}.p b{display:block;font-size:18px;line-height:1.2}.p .z>span{font-size:15px;display:block;margin-top:2px}.p strong{display:block;margin-top:6px;color:#A81F16;font-size:16px;line-height:1.25}.p.y{background:#FFE39A;transform:rotate(-2deg)}.p.i{opacity:.8}""",
f'<div class="r"><div class="t"><b>Arbiter</b><span>Finished work joins the quilt. The loose, yellow pieces need you.</span></div><div class="g">{cols}<section><h2>Done</h2><em>60 patches</em>{q}</section></div></div>',
"Cards are pieces of cloth with a pattern for each project. The Done column becomes a real quilt. Best at: making Done rewarding. Risk: the sewing words need the plain stage names beside them.")
# 26 Quiet Board
PC=dict(Harbor="#C4472F",Lantern="#2F6DB5",Kiln="#A8690F",Tern="#4F7331")
cols=""
for c in range(1,6):
    cs="".join(f'<button class="c{" on" if t=="Tide alert" else ""}"><span class="q"><i style="background:{PC[p]}"></i>{p}</span><b>{t}</b><span>{w}</span>{f"""<strong>{x}</strong>""" if n else (f"""<span class="{"bad" if "fail" in x else ""}">{x}</span>""" if x else "")}</button>' for cc,p,t,w,x,n in D if cc==c)
    cols+=f'<section><header><h2>{COL[c]}</h2><em class="{"f" if c==2 else ""}">{LIM[c] or "2"}</em></header>{cs}</section>'
B("Quiet-Board","26 Quiet Board","Hanken+Grotesk:wght@400;500;600;700",
""".r{width:1440px;height:900px;background:#fff;color:#1A211E;font-family:'Hanken Grotesk',sans-serif;overflow:hidden;font-size:15px;display:grid;grid-template-rows:64px 1fr;grid-template-columns:1fr 356px}
.t{grid-column:1/3;display:flex;align-items:center;gap:8px;padding:0 20px;border-bottom:1px solid #DFE4E1}.t b{font-size:18px;margin-right:16px}.t button{height:36px;padding:0 14px;border-radius:8px;font-weight:500}.t .on{background:#E3ECE7;font-weight:600}.t .y{margin-left:auto;background:#FFE08A;font-weight:600}
.k{display:grid;grid-template-columns:46px repeat(5,1fr) 46px;gap:8px;padding:14px 12px}.k>button{background:#F1F4F2;border-radius:10px;display:flex;justify-content:center;padding-top:16px}.k>button span{writing-mode:vertical-rl;font-weight:600;font-size:16px}
section{background:#F1F4F2;border-radius:10px;padding:8px;display:grid;gap:8px;align-content:start;min-width:0}header{display:flex;justify-content:space-between;padding:6px 6px 4px}h2{font-size:16px;margin:0;font-weight:650}em{font-style:normal;color:#56625C}em.f{color:#9A3412;font-weight:700}
.c{background:#fff;border-radius:8px;padding:12px;text-align:left;box-shadow:0 1px 2px rgba(20,40,30,.14)}.c span{display:block;color:#56625C;line-height:1.4}.c b{display:block;font-size:17px;font-weight:650;margin:3px 0 2px}.c .q{display:flex;align-items:center;gap:7px}.q i{width:9px;height:9px;border-radius:3px}.c strong{display:inline-block;background:#FFE08A;border-radius:6px;padding:4px 9px;margin-top:8px;font-weight:600}.c .bad{color:#A32A12;font-weight:600}.c.on{outline:2.5px solid #0E6B4C}
aside{border-left:1px solid #DFE4E1;padding:24px;display:flex;flex-direction:column}aside h1{font-size:26px;margin:6px 0 8px;letter-spacing:-.02em;font-weight:650}aside p{font-size:16px;line-height:1.5;margin:0 0 18px;color:#36423C}aside h3{font-size:16px;margin:0 0 6px}aside ul{list-style:none;padding:0;margin:0 0 20px;font-size:16px}aside li{display:flex;justify-content:space-between;padding:8px 0;border-top:1px solid #E6EAE8}aside li span{color:#0E6B4C;font-weight:600}aside li span.n{color:#8A4B00}
.a{margin-top:auto;display:grid;gap:8px}.a button{height:46px;border-radius:9px;font-weight:600;font-size:16px;border:1px solid #BAC4BE}.a button:first-child{background:#0E6B4C;color:#fff;border-color:#0E6B4C}""",
f'<div class="r"><div class="t"><b>Arbiter</b><button class="on">Board</button><button>Inbox</button><button>Sprint 4</button><button>All projects</button><button>All agents</button><button class="y">3 need you</button></div><div class="k"><button aria-label="Open Ideas"><span>Ideas, 4</span></button>{cols}<button aria-label="Open Done"><span>Done, 4</span></button></div><aside><span class="q" style="display:flex;align-items:center;gap:7px"><i style="background:#C4472F"></i>Harbor, sprint 4</span><h1>Tide alert</h1><p>When a tide is 30 minutes from the user’s mark, the app shall send one alert.</p><h3>Checks before Done</h3><ul><li>Tests at this commit<span>14 passed</span></li><li>Review by OpenCode<span>Clear</span></li><li>Open questions<span>None</span></li><li>Check at the harbor wall<span class="n">Not done</span></li></ul><h3>Path of this card</h3><ul><li>Built by Claude, moss<span>41 min</span></li><li>Sent back once<span class="n">1 fault</span></li><li>Tested by agy<span>6 min</span></li></ul><div class="a"><button>Merge and move to Done</button><button>Send back to Building</button></div></aside></div>',
"The familiar kanban, made with care. Ideas and Done fold away, and a card opens beside the board with its checks and its path. Best at: daily work from day one. Risk: it looks like other good tools.")
