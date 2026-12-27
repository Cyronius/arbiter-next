import math, random
from k import D, COL
T=[]
HL=["4 ideas","3 of 5","4 of 4, full","2 of 3","2 of 3","2 wait","4 this week"]
def hx(c): return [int(c[i:i+2],16) for i in (1,3,5)]
def mix(a,b,t): return "#"+"".join("%02X"%round(p*(1-t)+q*t) for p,q in zip(hx(a),hx(b)))
def lum(c): return sum(k*((v/255/12.92) if v/255<=.03928 else ((v/255+.055)/1.055)**2.4) for k,v in zip((.2126,.7152,.0722),hx(c)))
def con(a,b): x,y=sorted((lum(a),lum(b))); return (y+.05)/(x+.05)
def ink(bg,*o):
    b=max(o,key=lambda c:con(c,bg)); assert con(b,bg)>=4.5,(bg,b,con(b,bg)); return b
MK=dict(Harbor="M8 1v10H2zM9 4v7h5zM1 12h14l-2 3H3z",Lantern="M5 4h6l1 9H4zM6 1h4v2H6zM3 14h10v2H3z",Kiln="M8 0c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 2 2 2 0-3-1-5 1-8z",Tern="M1 4c3-2 5-1 7 3 2-4 4-5 7-3-3 0-5 3-7 9-2-6-4-9-7-9z")
def mark(p,s=15): return f'<svg width="{s}" height="{s}" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="{MK[p]}"></path></svg>'
def facts(p,t,w,x,n): return f'<span class="q">{mark(p)}{p}</span><b>{t}</b>'+(f'<span>{w}</span>' if w else '')+((f'<strong>{x}</strong>' if n else f'<span>{x}</span>') if x else '')
def cards(c,fn): return "".join(fn(i,*d[1:]) for i,d in enumerate([d for d in D if d[0]==c]))
TOP='<div class="t"><b>Arbiter</b><span>3 cards need you</span></div>'
BASE=""".r{width:1440px;height:900px;overflow:hidden;position:relative}.c{display:block;width:100%;text-align:left;position:relative}.c b,.c span,.c strong{display:block}.c .q{display:flex;align-items:center;gap:6px}.g{display:grid;grid-template-columns:repeat(7,1fr);position:relative}.t{display:flex;justify-content:space-between;align-items:center;position:relative}h2,em{margin:0;font-style:normal;display:block}"""
def B(slug,title,fonts,css,body,note): T.append(dict(slug=slug,title=title,fonts=fonts,css=BASE+css,body=f'<div class="r">{body}</div>',note=note))

# 27 Overprint
Y,P,U="#FFD400","#FF5C9E","#2F7BEA"
ART=dict(Harbor=('<circle cx="112" cy="28" r="21"></circle>','<path d="M58 4v42H24z"></path><path d="M63 14v32h26z"></path>','<path d="M0 46q14-9 28 0t28 0 28 0 28 0 28 0 28 0V64H0z"></path>'),
Lantern=('<circle cx="80" cy="32" r="30"></circle>','<path d="M62 14h36l6 40H56z"></path>','<path d="M68 6h24v8H68zM52 54h56v7H52zM77 14h6v40h-6z"></path>'),
Kiln=('<path d="M80 2c8 18 32 24 32 48v14H48V50c0-14 10-18 14-26 4 8 8 8 12 6 0-12-2-18 6-28z"></path>','<path d="M20 64V34a60 34 0 0 1 120 0v30h-28V46a32 20 0 0 0-64 0v18z"></path>','<path d="M20 50h28v5H20zM112 50h28v5h-28zM34 34h20v5H34zM106 34h20v5h-20zM66 12h28v5H66z"></path>'),
Tern=('<path d="M0 34h160v14H0z"></path>','<path d="M80 40C66 10 40 4 12 16c28 0 48 14 68 40z"></path>','<path d="M80 40c14-30 40-36 68-24-28 0-48 14-68 40z"></path>'))
def art(p,c):
    if c==0: return f'<svg class="a" viewBox="0 0 160 64" aria-hidden="true"><g fill="none" stroke="#8088A8" stroke-width="1.3" stroke-dasharray="4 3">{"".join(ART[p])}</g></svg>'
    off=[(0,0),[0,0,(5,-3),(4,-3),(2,-1),(0,0),(0,0)][c],[0,0,0,(-5,3),(-2,1),(0,0),(0,0)][c]]
    o=f'<svg class="a" viewBox="0 0 160 64" aria-hidden="true">'
    for k in range(min(c,3)): o+=f'<g fill="{(Y,P,U)[k]}" style="mix-blend-mode:multiply" transform="translate({off[k][0] if off[k] else 0} {off[k][1] if off[k] else 0})">{ART[p][k]}</g>'
    if c==5: o+='<path d="M2 12V2h10M148 2h10v10M158 52v10h-10M12 62H2V52" fill="none" stroke="#17174A" stroke-width="1.5"></path>'
    return o+'</svg>'
B("Overprint-Board","27 Overprint","Bricolage+Grotesque:wght@400;500;700;800",""".r{background:#E9EDF1;color:#17174A;font-family:'Bricolage Grotesque',sans-serif}.t{padding:0 26px;height:72px;font-size:18px}.t b{font-size:26px;font-weight:800}.g{padding:0 18px;gap:12px}h2{font-size:26px;font-weight:800;letter-spacing:-.03em;line-height:1}em{font-size:16px;margin-top:3px}.k{display:flex;margin:8px 0 14px;height:20px}.k i{width:20px;height:20px;border-radius:50%;margin-right:-5px;mix-blend-mode:multiply;border:1.5px solid #17174A}
.c{background:#fff;margin-bottom:11px;font-size:15px;line-height:1.28;padding-bottom:10px}.c .a{display:block;width:100%;height:62px;background:#F8FAFB;margin-bottom:7px;isolation:isolate}.c>span,.c>b,.c>strong{margin:0 11px}.c b{font-size:18px;font-weight:700;line-height:1.15}.c.y{background:#FFD400}.c.y .a{background:#fff}.c.y strong{background:#17174A;color:#fff;padding:4px 8px;margin-top:5px;font-weight:700;width:max-content;max-width:150px}""",
TOP+'<div class="g">'+"".join(f'<section><h2>{COL[c]}</h2><em>{HL[c]}</em><div class="k">'+"".join(f'<i style="background:{(Y,P,U)[k] if k<c else "transparent"}"></i>' for k in range(3))+'</div>'+cards(c,lambda i,p,t,w,x,n:f'<button class="c{" y" if n else ""}">{art(p,c)}{facts(p,t,w,x,n)}</button>')+'</section>' for c in range(7))+'</div>',
"A print shop. Each stage adds one ink, and the layers line up as the checks pass. Done is the finished print. Best at: progress you can see in every card. Risk: the pictures use space, so a full column needs a scroll.")

# 28 Stained Glass
GC=dict(Harbor="#3F86E8",Lantern="#F0A92B",Kiln="#F0606C",Tern="#35B07A"); random.seed(3); cols=""
for c in range(7):
    lit=[.2,.3,.42,.54,.68,.8,1][c]; lat=""
    for r in range(-1,11):
        for q in range(0,5):
            x=q*48+(24 if r%2 else 0); y=r*46; lat+=f'<path d="M{x} {y}l24 46-24 46-24-46z" fill="{mix("#10131F",random.choice(["#2F62B8","#2A8FA0","#5A4BB5","#3873C9"]),.18+lit*random.uniform(.45,.8))}"></path>'
    def cd(i,p,t,w,x,n):
        bg="#FFF3C4" if n else mix("#131624",GC[p],lit if c<6 else .95); bg=mix(bg,"#FFFFFF",.12) if max(con(bg,"#FFFFFF"),con(bg,"#12131C"))<4.6 else bg; fg=ink(bg,"#FFFFFF","#12131C")
        tri="".join(f'<path d="{d}" fill="{mix(bg,"#FFFFFF" if k%2 else "#10131F",.10+.08*k) if not n else ["#F0A92B","#FFD978","#E2475A","#F7BE4A"][k]}"></path>' for k,d in enumerate(["M0 0h30L0 40z","M30 0v60L0 40z","M0 40l30 20L0 84z","M30 60v60H0V84z"]))
        return f'<button class="c" style="background:{bg};color:{fg}"><svg class="f" viewBox="0 0 30 120" preserveAspectRatio="none" aria-hidden="true"><g stroke="#0B0C12" stroke-width="3">{tri}</g></svg>{facts(p,t,w,x,n)}</button>'
    hb="#FFE08A" if c==5 else mix("#171B2C","#4A5FA8",lit*.9)
    cols+=f'<section><svg class="l" viewBox="0 0 186 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g stroke="#0B0C12" stroke-width="4">{lat}</g></svg><header style="background:{hb};color:{ink(hb,"#FFFFFF","#12131C")}"><h2>{COL[c]}</h2><em>{HL[c]}</em></header>{cards(c,cd)}</section>'
B("Stained-Glass-Board","28 Stained Glass","Grenze+Gotisch:wght@500;700&family=Grenze:wght@400;500;600;700",""".r{background:#0B0C12;color:#F5F2E8;font-family:Grenze,serif}.t{padding:0 28px;height:60px;font-size:21px}.t b{font-family:'Grenze Gotisch';font-size:32px;font-weight:700}.g{gap:11px;padding:0 14px;height:824px}section{position:relative;border-radius:93px 93px 0 0;overflow:hidden;background:#0B0C12;border:3px solid #3A3D4C}.l{position:absolute;left:0;right:0;bottom:0;width:100%;height:100%}header{height:142px;padding-top:58px;text-align:center;position:relative;border-bottom:7px solid #0B0C12}h2{font-family:'Grenze Gotisch';font-size:34px;font-weight:700;line-height:1}em{font-size:19px}
.c{border-bottom:7px solid #0B0C12;padding:9px 40px 11px 14px;font-size:17px;line-height:1.15}.c b{font-size:21px;font-weight:700;line-height:1.1;margin:2px 0}.c strong{font-size:18px;color:#8E1526}.f{position:absolute;right:0;top:0;width:30px;height:100%}""",
TOP+f'<div class="g">{cols}</div>',"Seven windows. Glass is dark at the idea and fills with light as work moves right. Pale gold panes need you. Best at: drama, and a Done column that feels earned. Risk: strong color, so it is a theme for an evening mood.")

# 29 Chrysalis
WC=dict(Harbor="#2F7FD8",Lantern="#F39A1E",Kiln="#E0403F",Tern="#1C9A78")
def bug(p,c):
    k=WC[p]; g="#3E7A2C"; d="#1F3319"
    leaf=f'<path d="M14 40q34-26 72-6-30 22-72 6z" fill="#7DBB4A"></path><path d="M16 40q34-8 66-6" stroke="{g}" stroke-width="2" fill="none"></path>'
    cat=lambda n,x0,r: "".join(f'<circle cx="{x0+j*r*1.35:.0f}" cy="{30-(5 if j%2 else 0)}" r="{r}" fill="{k if j%2 else mix(k,"#FFFFFF",.45)}"></circle>' for j in range(n))+f'<circle cx="{x0+(n-.75)*r*1.35:.0f}" cy="24" r="2" fill="{d}"></circle>'
    s={0:leaf+f'<ellipse cx="50" cy="28" rx="6" ry="8" fill="#fff" stroke="{k}" stroke-width="3"></ellipse>',1:leaf+cat(4,34,6),2:leaf+cat(7,18,8),
       3:f'<path d="M20 5h60" stroke="{g}" stroke-width="5" stroke-linecap="round"></path><path d="M50 6v22q0 16 14 14 9-2 7-10" fill="none" stroke="{k}" stroke-width="11" stroke-linecap="round"></path><path d="M50 10v18q0 14 13 13" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 7"></path>',
       4:f'<path d="M20 5h60" stroke="{g}" stroke-width="5" stroke-linecap="round"></path><path d="M50 5c16 8 15 28 0 43-15-15-16-35 0-43z" fill="{mix(k,"#9CCB62",.45)}"></path><path d="M41 18q9 5 18 0M40 26q10 5 20 0" stroke="#fff" stroke-width="2" fill="none"></path>',
       5:f'<path d="M20 5h60" stroke="{g}" stroke-width="5" stroke-linecap="round"></path><path d="M50 22q26-20 32 0-2 16-30 16z" fill="{k}" stroke="{d}" stroke-width="2.5"></path><path d="M50 5c14 8 13 28 0 43-15-15-16-35 0-43z" fill="#F6F0C8" stroke="{d}" stroke-width="2"></path><path d="M50 10l-4 9 7 6-6 8 4 8" fill="none" stroke="{d}" stroke-width="2"></path>',
       6:f'<g stroke="{d}" stroke-width="2.5"><path d="M50 26C36-2 12 0 14 18c1 10 20 14 36 8z" fill="{k}"></path><path d="M50 26C64-2 88 0 86 18c-1 10-20 14-36 8z" fill="{k}"></path><path d="M50 27c-16 0-26 8-20 16 8 8 18-4 20-16zM50 27c16 0 26 8 20 16-8 8-18-4-20-16z" fill="{mix(k,"#FFFFFF",.5)}"></path><path d="M50 14v26M50 15l-6-9M50 15l6-9" fill="none" stroke-linecap="round"></path></g><circle cx="26" cy="14" r="3" fill="#fff"></circle><circle cx="74" cy="14" r="3" fill="#fff"></circle>'}[c]
    return f'<svg class="a" width="100" height="50" viewBox="0 0 100 50" aria-hidden="true">{s}</svg>'
br='<svg class="br" width="1440" height="60" viewBox="0 0 1440 60" aria-hidden="true"><path d="M0 34C200 14 380 46 620 28s420 22 820-4" fill="none" stroke="#5B4320" stroke-width="11"></path>'+"".join(f'<path d="M{x} {30+4*math.sin(x):.0f}q{14*s} -26 {44*s} -22q{-8*s} 24 {-44*s} 22z" fill="{f}"></path>' for x,s,f in [(60,1,"#4E9A3A"),(262,-1,"#6BB04A"),(430,1,"#3F8A38"),(655,1,"#6BB04A"),(828,-1,"#4E9A3A"),(1050,1,"#3F8A38"),(1215,-1,"#6BB04A"),(1390,-1,"#4E9A3A")])+'</svg>'
B("Chrysalis-Board","29 Chrysalis","Gabarito:wght@400;500;600;700;800",""".r{background:#E4F2A8;color:#1F3319;font-family:Gabarito,sans-serif}.t{padding:0 28px;height:64px;font-size:19px}.t b{font-size:26px;font-weight:800}.g{padding:0 18px;gap:14px}header{height:104px;padding:4px 6px}h2{font-size:27px;font-weight:700;line-height:1.05}em{font-size:17px}.br{position:absolute;left:0;top:118px;z-index:0}
.c{background:#FFFFFF;border-radius:20px;padding:10px 14px 12px;font-size:16px;line-height:1.22;margin-bottom:18px}.c:before{content:"";position:absolute;left:50%;top:-20px;width:3px;height:20px;background:#5B4320}.c .a{display:block;margin:0 auto 4px;width:88px;height:44px}.c b{font-size:19px;font-weight:700;line-height:1.12}.c.y{background:#FF8DB8}.c.y strong{font-size:18px;font-weight:700}""",
TOP+br+'<div class="g">'+"".join(f'<section><header><h2>{COL[c]}</h2><em>{HL[c]}</em></header>{cards(c,lambda i,p,t,w,x,n:f"""<button class="c{" y" if n else ""}">{bug(p,c)}{facts(p,t,w,x,n)}</button>""")}</section>' for c in range(7))+'</div>',
"Every task grows up: egg, caterpillar, chrysalis, butterfly. Wing color shows the project, and pink cards need you. Best at: joy, and stages a child can read. Risk: cute may wear thin in serious work.")

# 30 Record Shop
SC=dict(Harbor="#1D56B0",Lantern="#FFF6DF",Kiln="#C9341C",Tern="#14664A")
def disc(p,r=50): return f'<circle cx="50" cy="50" r="50" fill="#17110D"></circle><g fill="none" stroke="#4A403A" stroke-width="1"><circle cx="50" cy="50" r="44"></circle><circle cx="50" cy="50" r="38"></circle><circle cx="50" cy="50" r="32"></circle><circle cx="50" cy="50" r="26"></circle></g><circle cx="50" cy="50" r="17" fill="{SC[p]}"></circle><circle cx="50" cy="50" r="3" fill="#F6C22D"></circle>'
def rec(c):
    def f(i,p,t,w,x,n):
        bg=SC[p]; return f'<button class="c"><svg class="d" style="right:{34-[0,6,12,18,24,30,34][c]}px" width="100" height="100" viewBox="0 0 100 100" aria-hidden="true">{disc(p)}</svg><span class="s" style="background:{bg};color:{ink(bg,"#FFFFFF","#2A1608")}">{facts(p,t,w,x,n)}</span></button>'
    return f
tt=f'<svg class="tt" width="186" height="186" viewBox="0 0 186 186" role="img" aria-label="Turntable"><rect width="186" height="186" rx="12" fill="#8A4B22"></rect><g transform="translate(14 22) scale(1.36)">{disc("Harbor")}</g><path d="M168 18v70l-38 34" fill="none" stroke="#F3EAD8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="168" cy="18" r="11" fill="#F3EAD8"></circle></svg>'
B("Record-Shop-Board","30 Record Shop","Shrikhand&family=Familjen+Grotesk:wght@400;500;600;700",""".r{background:#F6C22D;color:#2A1608;font-family:'Familjen Grotesk',sans-serif}.t{padding:0 26px;height:70px;font-size:18px;z-index:1}.t b{font-family:Shrikhand;font-size:30px;font-weight:400}.g{height:830px}section{padding:12px 6px 0 14px;position:relative}section.m{background:#2A1608;color:#FFF6DF;border-radius:20px 20px 0 0}h2{font-family:Shrikhand;font-weight:400;font-size:27px;line-height:1.1;white-space:nowrap}em{font-size:17px;margin-bottom:16px}
.c{padding-right:34px;margin-bottom:14px}.c .s{padding:10px 10px 12px 12px;position:relative;font-size:15px;line-height:1.25;min-height:106px}.c .d{position:absolute;top:3px}.c b{font-size:18px;font-weight:700;line-height:1.12;margin:2px 0}.c strong{background:#F6C22D;color:#2A1608;border-radius:14px;padding:4px 10px;margin-top:6px;font-weight:700;width:max-content;max-width:100%}.tt{position:absolute;left:10px;bottom:22px}""",
TOP+'<div class="g">'+"".join(f'<section class="{"m" if c==5 else ""}"><h2>{COL[c]}</h2><em>{HL[c]}</em>{cards(c,rec(c))}{tt if c==5 else ""}</section>' for c in range(7))+'</div>',
"Tasks are records. The disc slides farther out of its sleeve at each stage, and your column has the turntable. Sleeve color shows the project. Best at: warmth and character. Risk: narrow sleeves need short titles.")

# 31 Overworld
PAL=dict(R="#D8402F",W="#FFFFFF",B="#2C6FC9",D="#6B3A1E",O="#8A5A2B",G="#B9BFCB",T="#1F7A3D",L="#FF7A1A",K="#4A4458",Y="#FFD23F",F="#E8396B",P="#5A3A22",S="#8FD3F7")
SP=[(["...WWW......",".WWWWWWWW...","WWWWWWWWWWWW"],-5),(["....RR....","...RRRR...","..RRRRRR..",".RRRRRRRR.","..WWWWWW..","..WBWWDW..","..WWWWDW.."],0),(["OOOOOOOO..","O...O.....","O..GGGGGG.","O..GBGGBG.","O..GGGGGG.","O..GBGGBG.","O..GGGGGG."],0),(["..T.....T...",".TTT...TTT..","TTTTT.TTTTT.",".TTT...TTT..","TTTTT.TTTTT.","..P.....P..."],0),([".....LL.....","....LLLL....","...KKLLKK...","..KKKKLKKK..",".KKKKKLLKKK.","KKKKKKKLKKKK"],0),(["K.K....K.K","KKK.KK.KKK","KKKKKKKKKK","KWKKYYKKWK","KKKYYYYKKK","KKKYYYYKKK"],0),(["..FFFF..","..FFFFFF","..FFFF..","..P.....","..P..YY.","..P.YYYY","..P.DDDD"],0)]
sc='<svg class="sc" width="1440" height="200" viewBox="0 0 144 20" shape-rendering="crispEdges" aria-hidden="true">'
for c in range(7):
    x0=round(c*144/7); w=round((c+1)*144/7)-x0; top,sub=[("#7CCB5A","#5BA83F")]*2 and [("#7CCB5A","#4F9A3C"),("#7CCB5A","#4F9A3C"),("#D9B26A","#B78A45"),("#4FA34A","#357A35"),("#6A6076","#4A4458"),("#8E95A8","#6A7086"),("#7CCB5A","#4F9A3C")][c]
    sc+=f'<rect x="{x0}" y="13" width="{w}" height="7" fill="{top}"></rect><rect x="{x0}" y="17" width="{w}" height="3" fill="{sub}"></rect>'+"".join(f'<rect x="{x0+q}" y="{16}" width="1" height="1" fill="{sub}"></rect>' for q in range(1,w,3))
    s,dy=SP[c]; sx=x0+(w-len(s[0]))//2
    for j,row in enumerate(s):
        q=0
        while q<len(row):
            e=q
            while e<len(row) and row[e]==row[q]: e+=1
            if row[q]!=".": sc+=f'<rect x="{sx+q}" y="{13-len(s)+j+dy}" width="{e-q}" height="1" fill="{PAL[row[q]]}"></rect>'
            q=e
sc+="".join(f'<rect x="{x}" y="14" width="2" height="1" fill="#FFF2B8"></rect>' for x in range(2,144,5))+'</svg>'
B("Overworld-Board","31 Overworld","Pixelify+Sans:wght@400;500;600;700&family=VT323",""".r{background:#8FD3F7;color:#14213D;font-family:'Pixelify Sans',sans-serif}.t{padding:0 26px;height:66px;font-family:VT323;font-size:25px}.t b{font-family:'Pixelify Sans';font-size:30px;font-weight:700}.g{padding:0 16px;gap:18px;z-index:1}header{background:#14213D;color:#fff;padding:7px 11px 9px;margin-bottom:18px}h2{font-size:25px;font-weight:600;line-height:1.1}em{font-family:VT323;font-size:21px;line-height:1;color:#CFE6FF}header.m{background:#B3261E}header.m em{color:#fff}.sc{position:absolute;left:0;bottom:0}
.c{background:#fff;padding:8px 10px 9px;font-family:VT323;font-size:20px;line-height:.98;margin-bottom:17px;box-shadow:0 -4px 0 #14213D,0 4px 0 #14213D,-4px 0 0 #14213D,4px 0 0 #14213D}.c b{font-size:25px;font-weight:400;line-height:.95;margin:2px 0}.c.y{background:#FFD23F}.c.y strong{font-weight:400;color:#8E1A12;font-size:21px}""",
TOP+sc+'<div class="g">'+"".join(f'<section><header class="{"m" if c==5 else ""}"><h2>{COL[c]}</h2><em>{HL[c]}</em></header>{cards(c,lambda i,p,t,w,x,n:f"""<button class="c{" y" if n else ""}">{facts(p,t,w,x,n)}</button>""")}</section>' for c in range(7))+'</div>',
"The board is a game map. Work leaves the village, passes the building site, the woods and the volcano, and stops at your castle gate. Best at: fun, with clear places. Risk: a pixel font is slower to read in long text.")

# 32 The Stacks
BC=dict(Harbor="#1D4E89",Lantern="#EDAE49",Kiln="#B93A26",Tern="#3F6638"); LIM={1:5,2:4,3:3,4:3}
def book(c):
    def f(i,p,t,w,x,n):
        bg=BC[p]; fg=ink(bg,"#FFFFFF","#33111B"); dx=[0,8,3,11][i%4]
        return f'<button class="c{" y" if n else ""}" style="background:{bg};color:{fg};width:{190 if n else 178-dx}px;margin-left:{-10 if n else dx//2}px"><i style="background:{fg}"></i>{facts(p,t,w,x,n)}{"<u></u>" if n else ""}</button>'
    return f
B("Stacks-Board","32 The Stacks","Young+Serif&family=Source+Serif+4:wght@400;500;600;700",""".r{background:#F3C6CB;color:#33111B;font-family:'Source Serif 4',serif}.r:after{content:"";position:absolute;left:0;right:0;bottom:0;height:64px;background:#8A5233;border-top:8px solid #6B3C22}.t{padding:0 28px;height:72px;font-size:18px}.t b{font-family:'Young Serif';font-size:27px;font-weight:400}.g{height:756px;padding:0 20px;gap:22px}section{position:relative;display:flex;flex-direction:column}h2{font-family:'Young Serif';font-weight:400;font-size:26px;line-height:1.1}em{font-size:17px;margin-bottom:auto}
.c{height:104px;border-radius:5px 3px 3px 5px;padding:9px 3px 0 23px;font-size:15px;line-height:1.24;border-bottom:3px solid rgba(40,10,20,.35);flex:none}.c i{position:absolute;left:9px;top:0;bottom:0;width:5px;opacity:.55}.c b{font-family:'Young Serif';font-size:17px;font-weight:400;line-height:1.2;white-space:nowrap}.c strong{font-weight:700}.c u{position:absolute;right:12px;top:-9px;width:18px;height:52px;background:#FFE27A;clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%)}
.m{position:absolute;left:-6px;right:-6px;border-top:3px dashed #8E2440;font-size:15px;font-weight:600;color:#7A1B34;padding:2px 6px}.m.o{border-top-style:solid}.m span{position:absolute;right:0;bottom:5px}""",
TOP+'<div class="g">'+"".join(f'<section><h2>{COL[c]}</h2><em>{HL[c]}</em>'+(f'<div class="m{" o" if c==2 else ""}" style="bottom:{LIM[c]*104}px"><span>Limit {LIM[c]}</span></div>' if c in LIM else "")+cards(c,book(c))+'</section>' for c in range(7))+'</div>',
"Columns are piles of books that grow from the floor. A dashed line is the card limit, so a full stage is a pile that reached its line. A yellow ribbon means it needs you. Best at: limits you can see. Risk: you read a pile from the bottom.")

# 33 Moonrise
def moon(f,r=25):
    if f==0: lit=""
    else:
        rx=abs(1-2*f)*r; lit=f'<path d="M30 {30-r}A{r} {r} 0 0 1 30 {30+r}A{rx:.1f} {r} 0 0 {1 if f>.5 else 0} 30 {30-r}z" fill="#D9D2B4"></path>'
    return f'<svg width="60" height="60" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="{r}" fill="#262D47" stroke="#3E4767" stroke-width="1.5"></circle>{lit}</svg>'
random.seed(9); st="".join(f'<circle cx="{random.randint(0,1440)}" cy="{random.randint(560,800)}" r="{random.choice([1,1,1.6])}" fill="#8089AB"></circle>' for _ in range(70))
B("Moonrise-Board","33 Moonrise","Albert+Sans:wght@400;500;600;700",""".r{background:#151A2D;color:#C3C9DC;font-family:'Albert Sans',sans-serif}.t{padding:0 28px;height:62px;font-size:18px}.t b{font-size:23px;font-weight:700}.g{padding:0 20px;gap:14px}header{padding:0 4px 14px}header svg{margin-left:-4px;display:block;margin-bottom:8px}h2{font-size:23px;font-weight:600;line-height:1.1}em{font-size:16px;color:#98A1BF;margin-top:2px}.bg{position:absolute;left:0;top:0}
.c{background:#20273E;border-radius:14px;padding:12px 14px 13px;font-size:15.5px;line-height:1.35;margin-bottom:11px;color:#A3ABC6}.c b{font-size:18px;font-weight:600;color:#D0D5E5;line-height:1.2;margin:2px 0}.c.y{background:#3B3A41;color:#CFC8AE}.c.y b,.c.y strong{color:#EBE2BF}.c.y strong{font-weight:700;margin-top:3px}""",
f'<svg class="bg" width="1440" height="900" viewBox="0 0 1440 900" aria-hidden="true">{st}<path d="M0 820q180-70 380-20t420-30 330 20 310-30v140H0z" fill="#101425"></path><path d="M0 862q240-50 520-10t500-14 420-6v68H0z" fill="#0C101E"></path></svg>'+TOP+'<div class="g">'+"".join(f'<section><header>{moon([0,.16,.34,.5,.68,.86,1][c])}<h2>{COL[c]}</h2><em>{HL[c]}</em></header>{cards(c,lambda i,p,t,w,x,n:f"""<button class="c{" y" if n else ""}">{facts(p,t,w,x,n)}</button>""")}</section>' for c in range(7))+'</div>',
"For tired eyes. The night partner of Daybreak: the moon fills as work moves right. Soft blue-gray text, no white and no pure black. Cards that need you hold a little moonlight. Risk: dim in a sunny room.")

# 34 Ember
def coal(c):
    def f(i,p,t,w,x,n):
        bg="#7A3417" if n else ["#271D18","#2B1F18","#3D2417","#38231A","#33221A","#33221A","#2D2826"][c]; fg="#FFE3C4" if n else ("#ADA095" if c==6 else "#CFAE90"); h="#FFE3C4" if n else ("#C4B8AD" if c==6 else "#E6C6A6"); assert con(fg,bg)>=4.5
        return f'<button class="c" style="background:{bg};color:{fg}">{facts(p,t,w,x,n).replace("<b>",f"""<b style="color:{h}">""")}</button>'
    return f
random.seed(5); coals="".join(f'<path d="M{x} 900l{random.randint(8,18)}-{random.randint(26,54)} {random.randint(28,48)}-{random.randint(2,14)} {random.randint(18,34)} {random.randint(22,40)}v40z" fill="{mix("#1A110D","#8C3A16",max(0,1-abs(x-690)/620)*random.uniform(.35,1))}"></path>' for x in range(-20,1440,44))
B("Ember-Board","34 Ember","Bitter:wght@400;500;600;700",""".r{background:#1A1310;color:#D9B795;font-family:Bitter,serif}.r:before{content:"";position:absolute;left:0;right:0;bottom:0;height:420px;background:radial-gradient(ellipse 760px 330px at 50% 100%,rgba(140,58,22,.42),rgba(140,58,22,0))}.t{padding:0 28px;height:70px;font-size:17px}.t b{font-size:23px;font-weight:700}.g{padding:0 20px;gap:13px}header{padding:6px 4px 15px}h2{font-size:23px;font-weight:600;line-height:1.15}em{font-size:16px;color:#B39476;margin-top:2px}.hot{color:#F0A063}.fl{position:absolute;left:0;bottom:0}
.c{border-radius:7px;padding:12px 13px 13px;font-size:15px;line-height:1.36;margin-bottom:11px}.c b{font-size:17.5px;font-weight:600;line-height:1.2;margin:2px 0}.c strong{font-weight:700;margin-top:3px}""",
f'<svg class="fl" width="1440" height="120" viewBox="0 780 1440 120" aria-hidden="true">{coals}</svg>'+TOP+'<div class="g">'+"".join(f'<section><header><h2 class="{"hot" if c==5 else ""}">{COL[c]}</h2><em>{HL[c]}</em></header>{cards(c,coal(c))}</section>' for c in range(7))+'</div>',
"For tired eyes. A fire late at night: ideas are cold wood, active work is warm, and Done is gray ash. Only what needs you glows. Warm colors with very little blue light. Risk: project colors are not possible, so the symbols must work.")

# 35 Fog
random.seed(2); rid=""
for k in range(5):
    b=560+k*66; a=46-k*4; pts=" ".join(f"L{x} {b-a*math.sin(x/ (210+k*37)+k*1.9)-a*.45*math.sin(x/(83+k*9)+k):.0f}" for x in range(0,1460,20)); col=mix("#B3C0B9","#6F897C",k/4)
    rid+=f'<path d="M0 900{pts}L1440 900z" fill="{col}"></path>'
    if k>1: rid+="".join(f'<path d="M{x} {b-a*math.sin(x/(210+k*37)+k*1.9)-a*.45*math.sin(x/(83+k*9)+k)+8:.0f}l{-7-k*2} 0 {7+k*2} -{26+k*9} {7+k*2} {26+k*9}z" fill="{col}"></path>' for x in [random.randint(150*(k-1),1430) for _ in range(20)])
def fog(c):
    bg=mix("#BFCAC4","#E2E8E1",c/6); fg=mix("#44534C","#26342D",c/6); h=mix("#38463F","#17231D",c/6); assert con(fg,bg)>=4.5,con(fg,bg)
    return lambda i,p,t,w,x,n: f'<button class="c" style="background:{"#E6C3AC" if n else bg};color:{"#3F2415" if n else fg}">{facts(p,t,w,x,n).replace("<b>",f"""<b style="color:{"#331A0D" if n else h}">""")}</button>'
B("Fog-Board","35 Fog","Karla:wght@400;500;600;700",""".r{background:#B7C3BD;color:#23312A;font-family:Karla,sans-serif}.t{padding:0 28px;height:70px;font-size:18px}.t b{font-size:23px;font-weight:700}.g{padding:0 20px;gap:13px}header{padding:6px 4px 15px}h2{font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.15}em{font-size:16px;margin-top:2px;color:#34443C}.bg{position:absolute;left:0;top:0}
.c{border-radius:16px;padding:12px 14px 13px;font-size:16px;line-height:1.32;margin-bottom:11px}.c b{font-size:18.5px;font-weight:700;letter-spacing:-.01em;line-height:1.2;margin:2px 0}.c strong{font-weight:700;margin-top:3px}""",
f'<svg class="bg" width="1440" height="900" viewBox="0 0 1440 900" aria-hidden="true">{rid}</svg>'+TOP+'<div class="g">'+"".join(f'<section><header><h2>{COL[c]}</h2><em>{HL[c]}</em></header>{cards(c,fog(c))}</section>' for c in range(7))+'</div>',
"For tired eyes, by day. Ideas are half lost in the mist, and work gets clearer as it comes near. Soft sage, no bright white, and one warm clay color for what needs you. Risk: low energy, by design.")

# 36 E-Paper
def dots(c):
    if c==6: return '<svg class="d" width="100%" height="26" aria-hidden="true"><rect width="100%" height="26" fill="#2A2A28"></rect></svg>'
    return f'<svg class="d" width="100%" height="26" aria-hidden="true"><defs><pattern id="d{c}" width="6" height="6" patternUnits="userSpaceOnUse"><rect x="{3-[0,1,1.5,2,2.4,2.7][c]}" y="{3-[0,1,1.5,2,2.4,2.7][c]}" width="{2*[0,1,1.5,2,2.4,2.7][c]}" height="{2*[0,1,1.5,2,2.4,2.7][c]}" fill="#2A2A28"></rect></pattern></defs><rect x=".75" y=".75" width="99%" height="24.5" fill="url(#d{c})" stroke="#2A2A28" stroke-width="1.5"></rect></svg>'
B("E-Paper-Board","36 E-Paper","Atkinson+Hyperlegible:wght@400;700",""".r{background:#D3D2CB;color:#2A2A28;font-family:'Atkinson Hyperlegible',sans-serif}.t{margin:0 24px;height:66px;font-size:18px;border-bottom:1.5px solid #2A2A28}.t b{font-size:23px}.g{padding:18px 24px 0;gap:16px}.d{display:block;margin-bottom:9px}h2{font-size:23px;font-weight:700;line-height:1.1}em{font-size:16.5px;margin:2px 0 12px}
.c{border-top:1.5px solid #2A2A28;padding:11px 0 14px;font-size:16.5px;line-height:1.32}.c b{font-size:19px;font-weight:700;line-height:1.2;margin:2px 0}.c.y{background:#2A2A28;color:#D3D2CB;padding:11px 11px 14px;margin:0 0 9px}.c.y strong{margin-top:3px}""",
TOP+'<div class="g">'+"".join(f'<section>{dots(c)}<h2>{COL[c]}</h2><em>{HL[c]}</em>{cards(c,lambda i,p,t,w,x,n:f"""<button class="c{" y" if n else ""}">{facts(p,t,w,x,n)}</button>""")}</section>' for c in range(7))+'</div>',
"For tired eyes. Gray paper, gray ink, no color, no shadows and no motion, with a typeface made for easy reading. The bar fills with dots as work moves right. Black cards need you. It would also suit a real e-ink screen. Risk: plain, on purpose.")
