from kit import *
import math
# 11 Plain Words
A("Plain-Words","11 Plain Words","Gabarito:wght@400;500;600;700",
""".r{width:1440px;height:900px;background:#F7B733;color:#3A1D00;font-family:Gabarito,sans-serif;position:relative;overflow:hidden;padding:52px 96px}
.p{font-size:49px;line-height:1.34;letter-spacing:-.015em;margin:0;max-width:1180px;font-weight:500}.p+.p{margin-top:34px}
.p button{font:inherit;letter-spacing:inherit;line-height:1.1;background:#3A1D00;color:#FFE9BF;padding:1px 20px 5px;border-radius:14px}.p button.o{background:#FFE9BF;color:#3A1D00}.p a{color:inherit;text-decoration-thickness:3px;text-underline-offset:7px}
.f{position:absolute;left:96px;right:96px;bottom:48px;display:flex;justify-content:space-between;font-size:20px;font-weight:500}.g{font-size:22px;font-weight:700;margin-bottom:44px}""",
"""<div class="r"><div class="g">Arbiter</div><p class="p">Good afternoon. Harbor is almost done, but Codex wants to <a href="#">replace a branch</a>. <button>Let it</button> <button class="o">Don’t</button></p>
<p class="p">Kiln got worse in round 2. I would <button>go back to round 1</button> but you can also <button class="o">try once more</button> with <a href="#">most of tonight’s quota</a>.</p>
<p class="p">Keep old tide data for <button class="o">24 hours</button> or <button>72 hours</button>? The reviewer says 72. Everything else moves without you.</p>
<div class="f"><span>Four agents work now. One machine is asleep.</span><span>Last contact with quarry: 09:40</span></div></div>""",
"No panels at all. Arbiter writes one short briefing, and the choices are words inside it. Best at: the phone and the first minute of the day. Risk: it needs very good writing from a model, every time.")
# 12 Team Sheet
def shirt(x,y,c,num,role,who,sub,t="#fff"): return f'<g transform="translate({x} {y})"><path d="M-24-40L-62-22l12 34 16-6v52h68V6l16 6 12-34-38-18q-24 18-48 0z" fill="{c}" stroke="#fff" stroke-width="3"></path><text y="32" text-anchor="middle" font-size="40" font-weight="800" fill="{t}">{num}</text><text y="92" text-anchor="middle" font-size="23" font-weight="700" fill="#fff">{who}</text><text y="117" text-anchor="middle" font-size="18" fill="#E4F2FF">{role}</text><text y="140" text-anchor="middle" font-size="17" fill="#E4F2FF">{sub}</text></g>'
v='<svg width="800" height="900" viewBox="0 0 800 900" role="img" aria-label="The team for Harbor in formation" style="position:absolute;left:0;top:0" font-family="Kumbh Sans"><rect width="800" height="900" fill="#2A648F"></rect>'+"".join(f'<rect y="{i*180}" width="800" height="90" fill="#2F6B95"></rect>' for i in range(5))
v+='<g fill="none" stroke="#fff" stroke-width="4"><path d="M40 40H760V860H40zM40 450H760M230 860V730H570V860M230 40V170H570V40"></path><circle cx="400" cy="450" r="134"></circle></g>'
v+=shirt(400,690,"#FFD23F",1,"Tester","agy","waits for quarry","#6B1029")+shirt(210,560,"#6B1029",4,"Reviewer","OpenCode","reads the map loader")+shirt(590,560,"#6B1029",5,"Spec writer","Claude","rests")+shirt(400,398,"#6B1029",10,"Conductor","Claude","plans two tasks")+shirt(215,170,"#6B1029",9,"Builder","Codex","holds for your answer")+shirt(585,170,"#6B1029",11,"Builder","Claude","writes the alert")
v+='<circle cx="270" cy="120" r="17" fill="#FFD23F"></circle><path d="M270 110v12M270 127v2" stroke="#6B1029" stroke-width="5" stroke-linecap="round"></path></svg>'
A("Team-Sheet","12 Team Sheet","Kumbh+Sans:wght@400;500;600;700;800;900",
""".r{width:1440px;height:900px;background:#A9D6F5;color:#4F0B1E;font-family:'Kumbh Sans',sans-serif;position:relative;overflow:hidden}.s{position:absolute;left:800px;right:0;top:0;bottom:0;padding:44px 56px;display:flex;flex-direction:column}
h1{font-size:92px;line-height:.9;letter-spacing:-.04em;font-weight:900;margin:0}.s>p{font-size:21px;margin:14px 0 26px}
.q{background:#6B1029;color:#fff;padding:26px 28px;margin:0 -56px 0 0}.q h2{font-size:27px;line-height:1.2;margin:0 0 18px;font-weight:700}.q div{display:flex;gap:12px}.q button{height:54px;padding:0 24px;font-weight:700;font-size:18px;border-radius:4px;background:#fff;color:#6B1029}.q button:first-child{background:#FFD23F}
h3{font-size:23px;margin:26px 0 6px;font-weight:800}.b{display:grid;grid-template-columns:1fr 140px 116px;align-items:center;border-top:2px solid #6FAFD8;padding:9px 0;font-size:19px}.b b{font-weight:700}.b button{height:44px;border:2px solid #4F0B1E;border-radius:4px;font-weight:700;font-size:16px}""",
f"""<div class="r">{v}<section class="s"><h1>Harbor</h1><p>Sprint 4. Nine done, two to go. 38% of the budget is left.</p><div class="q"><h2>Codex wants to replace the branch <span style='white-space:nowrap'>tide-cache</span></h2><div><button>Play on</button><button>Stop the move</button><button>Always fine here</button></div></div>
<h3>On the bench</h3><div class="b"><b>Codex</b><span>65% quota left</span><button>Bring on</button></div><div class="b"><b>Claude</b><span>38% quota left</span><button>Bring on</button></div><div class="b"><b>agy</b><span>8% quota left</span><button>Bring on</button></div><div class="b"><b>Local model</b><span>On atlas, free</span><button>Bring on</button></div></section></div>""",
"A matchday programme. Agents have roles and positions, and you make substitutions when quota runs out. Best at: choosing who does the work. Risk: it is about the team more than about the task.")
# 13 Pressure Chart
def iso(cx,cy,rs,c,ph,sx=1.25):
    o=""
    for k,r in enumerate(rs):
        pts=[(cx+sx*(r*(1+.09*math.sin(3*a+ph)+.05*math.sin(2*a+ph*2)))*math.cos(a),cy+(r*(1+.09*math.sin(3*a+ph)+.05*math.sin(2*a+ph*2)))*math.sin(a)) for a in [i*math.pi/12 for i in range(24)]]
        d="M%.0f %.0f"%((pts[0][0]+pts[-1][0])/2,(pts[0][1]+pts[-1][1])/2)
        for i in range(24):
            x,y=pts[i]; nx,ny=pts[(i+1)%24]; d+=f"Q{x:.0f} {y:.0f} {(x+nx)/2:.0f} {(y+ny)/2:.0f}"
        o+=f'<path d="{d}z" fill="none" stroke="{c}" stroke-width="{2.6 if k==0 else 1.7}"></path>'
    return o
def L(x,y,l,n,s,c): return f'<text x="{x}" y="{y+20}" text-anchor="middle" font-size="66" font-weight="700" fill="{c}">{l}</text><text x="{x}" y="{y+52}" text-anchor="middle" font-size="24" font-weight="700" fill="#12323F">{n}</text><text x="{x}" y="{y+76}" text-anchor="middle" font-size="17" fill="#2A4F5E">{s}</text>'
v='<svg width="1440" height="900" viewBox="0 0 1440 900" role="img" aria-label="Weather map of attention across projects" style="position:absolute;inset:0" font-family="Figtree"><rect width="1440" height="900" fill="#CFE6EA"></rect><path d="M0 120Q180 60 330 150T560 330Q600 470 470 560T250 700Q120 790 0 740zM820 0Q850 130 980 160T1180 300Q1260 420 1440 400V0zM700 900Q760 760 930 740T1180 900z" fill="#F2F0C9"></path>'
v+=iso(330,350,[96,132,172,216,264],"#B3263A",.4)+iso(760,610,[84,120,160,204],"#B3263A",1.7)+iso(700,170,[70,104,142],"#2C6E8A",2.6)+iso(180,760,[66,98],"#2C6E8A",.2)
v+=L(330,320,"L","Harbor","3 wait, 2 hours","#B3263A")+L(760,580,"L","Kiln","1 waits, 40 min","#B3263A")+L(700,140,"H","Fernway","Quiet","#1D5B77")+L(180,730,"H","Orchard","Moves alone","#1D5B77")
fx=[(470,650),(530,600),(585,540),(625,470),(650,395)]
v+='<path d="M430 690Q600 580 660 340" fill="none" stroke="#1F5FBF" stroke-width="5"></path>'+"".join(f'<path d="M{x-14} {y+13}L{x+13} {y-14}L{x+20} {y+17}z" fill="#1F5FBF"></path>' for x,y in fx)
v+='</svg>'
A("Pressure-Chart","13 Pressure Chart","Figtree:wght@400;500;600;700;800",
""".r{width:1440px;height:900px;position:relative;overflow:hidden;font-family:Figtree,sans-serif;color:#12323F}.h{position:absolute;left:40px;top:28px;font-size:24px;font-weight:800}
.s{position:absolute;right:36px;top:36px;width:404px;background:#fff;border-radius:10px;padding:30px;box-shadow:0 18px 40px -18px rgba(18,50,63,.45)}h1{font-size:33px;line-height:1.14;margin:0 0 12px;letter-spacing:-.02em;font-weight:700}.s p{font-size:18px;line-height:1.5;margin:0 0 18px}
.s ul{list-style:none;padding:0;margin:0}.s li button{width:100%;text-align:left;padding:15px 0;border-top:1px solid #BFD6DC;font-size:18px;display:grid;grid-template-columns:1fr auto;gap:12px;line-height:1.35}.s li b{font-weight:700;display:block}.s li span{color:#3C6170}
.t{position:absolute;right:36px;bottom:36px;width:404px;background:#12323F;color:#E6F3F6;border-radius:10px;padding:24px 30px}.t h2{font-size:19px;margin:0 0 14px}.t div{display:grid;grid-template-columns:repeat(4,1fr);font-size:16px;gap:4px 0}.t b{font-size:22px;font-weight:700}""",
f"""<div class="r">{v}<div class="h">Arbiter</div><aside class="s"><h1>Low pressure over Harbor. Three items build up.</h1><p>A blocked push holds back two tasks. Clear it first and the rest moves by evening.</p><ul><li><button><span style="color:inherit"><b>Allow the push to tide-cache</b>Unblocks 2 tasks</span><span>2 h</span></button></li><li><button><span style="color:inherit"><b>Keep tide data 24 or 72 hours</b>Unblocks the alert</span><span>1 h</span></button></li><li><button><span style="color:inherit"><b>Review sprint 4</b>Nothing depends on it</span><span>4 min</span></button></li></ul></aside>
<div class="t"><h2>Forecast: items that will wait for you</h2><div><span>Now</span><span>16:00</span><span>20:00</span><span>Tomorrow</span><b>5</b><b>3</b><b>6</b><b>2</b></div></div></div>""",
"A weather map of your attention. Low pressure forms where work waits for you, and a front shows what blocks what. Best at: where to look first. Risk: the forecast must be honest, or it is only decoration.")
# 14 Quilt
def tri(x,y,s,a,b,f=0): return f'<path d="M{x} {y}h{s}v{s}h-{s}z" fill="{a}"></path><path d="{"M%d %dh%dl-%d %dz"%(x,y,s,s,s) if f else "M%d %dl%d %dh-%dz"%(x,y,s,s,s)}" fill="{b}"></path>'
def st(x,y,w,h): return f'<rect x="{x+7}" y="{y+7}" width="{w-14}" height="{h-14}" fill="none" stroke="#FFF6E8" stroke-opacity=".75" stroke-width="1.6" stroke-dasharray="7 5"></rect>'
pal=[("#D8352A","#F3B61F"),("#2743A6","#8CC5E8"),("#E46A9A","#5B1E5E"),("#118A6B","#F6D8A8")]
def block(x,y,pi,done,n=3,s=88):
    a,b=pal[pi]; o=""
    for k in range(n*n):
        i,j=k%n,k//n; X,Y=x+i*s,y+j*s
        if k<done:
            o+= (f'<rect x="{X}" y="{Y}" width="{s}" height="{s}" fill="{a}"></rect>' if (i,j)==(1,1) else tri(X,Y,s,a,b,(i+j)%2)) + st(X,Y,s,s)
        elif k==done: o+=f'<rect x="{X+5}" y="{Y+5}" width="{s-10}" height="{s-10}" fill="{b}" transform="rotate(5 {X+s/2} {Y+s/2})"></rect><path d="M{X+22} {Y+44}L{X+52} {Y+20}" stroke="#EAF6F6" stroke-width="3" stroke-linecap="round"></path><circle cx="{X+54}" cy="{Y+18}" r="6" fill="#EAF6F6" stroke="#1C2B33" stroke-width="2"></circle>'
        else: o+=f'<rect x="{X+3}" y="{Y+3}" width="{s-6}" height="{s-6}" fill="none" stroke="#9CC3C9" stroke-width="2" stroke-dasharray="4 7"></rect>'
    return o
v='<svg width="920" height="820" viewBox="0 0 920 820" role="img" aria-label="Quilt with a block for each project" style="position:absolute;left:48px;top:76px" font-family="Reddit Sans" fill="#EAF6F6">'
for i,(n,t,p,d) in enumerate([("Harbor","8 of 9 patches",0,8),("Lantern","4 of 9 patches",1,4),("Kiln","5 of 9 patches",2,5),("Orchard","9 of 9, sewn in",3,9),("Tern","2 of 9 patches",0,2),("Fernway","6 of 9, set aside",1,6)]):
    x=(i%3)*308; y=(i//3)*394; v+=block(x,y,p if i<4 else (p+2)%4,d)+f'<text x="{x}" y="{y+298}" font-size="24" font-weight="700">{n}</text><text x="{x}" y="{y+324}" font-size="18">{t}</text>'
v+="</svg>"
A("Quilt","14 Quilt","Reddit+Sans:wght@400;500;600;700;800",
""".r{width:1440px;height:900px;background:#1D5A66;color:#EAF6F6;font-family:'Reddit Sans',sans-serif;position:relative;overflow:hidden}.h{position:absolute;left:48px;top:24px;font-size:24px;font-weight:800}
.s{position:absolute;right:48px;top:76px;width:380px;bottom:56px;display:flex;flex-direction:column}h1{font-size:40px;line-height:1.08;margin:0 0 14px;letter-spacing:-.025em;font-weight:700}.s p{font-size:19px;line-height:1.5;margin:0 0 20px;color:#CFE6E8}
.s ul{margin:0 0 22px;padding:0;list-style:none;font-size:18px}.s li{display:grid;grid-template-columns:28px 1fr;padding:10px 0;border-top:1px solid #4A8590;align-items:center}.s li svg{display:block}
.s .g{height:62px;background:#F3B61F;color:#2A1D00;font-size:20px;font-weight:700;border-radius:8px;margin-bottom:10px}.s .n{height:56px;border:2px solid #8FBCC3;font-size:18px;font-weight:600;border-radius:8px}""",
f"""<div class="r"><div class="h">Arbiter</div>{v}<aside class="s"><h1>One patch left on Harbor. Sew it in?</h1><p>The alert is ready to merge. Once it is sewn in, it is part of the product.</p>
<ul>{"".join(f'<li><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="{"M2 9l5 5 9-11" if ok else "M9 3v8M9 14.5v1"}" fill="none" stroke="{"#9BE3B4" if ok else "#F3B61F"}" stroke-width="3" stroke-linecap="round"></path></svg>{t}</li>' for ok,t in [(1,"14 tests pass at this commit"),(1,"OpenCode reviewed it, no faults left"),(1,"The rule matches the approved spec"),(0,"Harbor wall check: not done by you yet")])}</ul>
<button class="g">Merge the alert</button><button class="n">Unpick it and send it back</button></aside></div>""",
"Each project is a quilt block and each finished task is sewn in. Loose patches are ready to merge, and gaps are still open. Best at: the pride of progress, seen at once. Risk: nine patches cannot show ninety tasks.")
# 15 While You Were Out
INK="#1B1B3A"
def bot(x,y,c,s=1,mood="o"):
    m={"o":'<path d="M-12 12q12 10 24 0"',"f":'<path d="M-12 17q12-10 24 0"',"d":'<path d="M-10 13h20"'}[mood]
    return f'<g transform="translate({x} {y}) scale({s})" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M-30 86v-26q0-20 30-20t30 20v26z" fill="{c}"></path><rect x="-36" y="-34" width="72" height="66" rx="20" fill="{c}"></rect><path d="M0-34v-16" fill="none"></path><circle cy="-54" r="6" fill="#fff"></circle><circle cx="-14" cy="-4" r="4" fill="{INK}"></circle><circle cx="14" cy="-4" r="4" fill="{INK}"></circle>{m} fill="none"></path></g>'
def bub(x,y,w,h,lines,tx,ty):
    return f'<path d="M{x+18} {y}h{w-36}q18 0 18 18v{h-36}q0 18-18 18H{tx+16}L{tx} {ty}L{tx-8} {y+h}H{x+18}q-18 0-18-18v-{h-36}q0-18 18-18z" fill="#fff" stroke="{INK}" stroke-width="3.5"></path>'+"".join(f'<text x="{x+20}" y="{y+34+i*25}" font-size="20" fill="{INK}">{l}</text>' for i,l in enumerate(lines))
def pan(x,y,w,h,c,inner,cap): return f'<svg x="{x}" y="{y}" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect x="2" y="2" width="{w-4}" height="{h-4}" fill="{c}" stroke="{INK}" stroke-width="4"></rect>{inner}<rect x="2" y="2" width="{len(cap)*9.6+30:.0f}" height="38" fill="#fff" stroke="{INK}" stroke-width="4"></rect><text x="16" y="28" font-size="18" font-weight="700" fill="{INK}">{cap}</text></svg>'
v='<svg width="1440" height="900" viewBox="0 0 1440 900" style="position:absolute;inset:0" font-family="Comic Neue" font-weight="700" role="img" aria-label="Comic of the work that happened while you were away">'
v+=pan(48,92,420,360,"#BFE6D5",bub(150,64,246,92,["The tide store works.","14 tests pass!"],170,196)+bot(110,250,"#37B28A",1.15),"11:20, atlas")
v+=pan(488,92,420,360,"#FFD9C7",bub(30,64,250,92,["I found a 40 MB file","in the history."],250,196)+bot(300,250,"#FF8A65",1.15,"d")+f'<path d="M50 340v-90h90v90z" fill="#8E7CC3" stroke="{INK}" stroke-width="4"></path><text x="95" y="302" font-size="20" text-anchor="middle" fill="#fff">40 MB</text>',"11:48, pebble")
v+=pan(928,92,464,360,"#CFD8FF",bub(40,64,250,92,["I removed it. But now","I must force the push."],120,196)+bot(110,250,"#37B28A",1.15,"f")+bot(350,262,"#FF8A65",1,"d"),"12:02, atlas")
v+=pan(48,472,420,380,"#FFE49A",bub(28,66,262,92,["Round 2 is worse. I","stopped to ask."],240,210)+f'<path d="M60 330L130 250L200 300" fill="none" stroke="#C2410C" stroke-width="7" stroke-linecap="round"></path><path d="M48 340h180" stroke="{INK}" stroke-width="4"></path>'+bot(310,268,"#5B8DEF",1.1,"f"),"12:30, Kiln")
v+='</svg>'
A("While-You-Were-Out","15 While You Were Out","Comic+Neue:wght@400;700",
f""".r{{width:1440px;height:900px;background:#F3F1FA;color:{INK};font-family:'Comic Neue',sans-serif;position:relative;overflow:hidden}}.h{{position:absolute;left:48px;right:48px;top:32px;display:flex;justify-content:space-between;font-size:26px;font-weight:700}}.h span{{font-size:20px}}
.y{{position:absolute;left:488px;top:472px;width:904px;height:380px;background:#fff;border:4px solid {INK};padding:40px 48px}}h1{{font-size:46px;line-height:1.08;margin:0 0 12px;font-weight:700;letter-spacing:-.015em}}.y p{{font-size:22px;line-height:1.4;margin:0 0 26px;max-width:720px}}
.y div{{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}}.y button{{min-height:92px;border:4px solid {INK};border-radius:26px;font-size:22px;line-height:1.2;font-weight:700;padding:10px 18px}}.y button:nth-child(1){{background:#8FE0B4}}.y button:nth-child(2){{background:#FFE49A}}.y button:nth-child(3){{background:#FFB3A1}}""",
f"""<div class="r"><div class="h">While you were out <span>Four panels since 11:20. Tap a panel to open the transcript.</span></div>{v}<section class="y"><h1>Now it is your panel. What do you say?</h1><p>Codex wants to replace six commits on the branch tide-cache. A copy of the old version is on moss.</p><div><button>“Go ahead.”</button><button>“Always fine on this branch.”</button><button>“No. Keep the history.”</button></div></section></div>""",
"Your absence as a comic. Each panel is one real event, and the last empty panel is your answer. Best at: catching up fast, with a smile. Risk: charming for a week, perhaps tiring after a year.")
