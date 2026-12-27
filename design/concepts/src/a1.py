from kit import *
# 01 Simul
G=[("Harbor","Your move","2 h",1,[("king",4,7,1),("rook",0,7,1),("pawn",3,4,1),("pawn",5,5,1),("bishop",2,4,1),("king",6,0,0),("queen",3,1,0),("pawn",4,3,0),("knight",5,2,0)]),
("Kiln","Your move","40 min",1,[("king",6,7,1),("queen",3,5,1),("pawn",5,6,1),("king",4,0,0),("rook",7,0,0),("pawn",2,3,0),("bishop",5,3,0)]),
("Lantern","Your move","9 min",1,[("king",2,7,1),("knight",4,4,1),("pawn",1,6,1),("rook",3,7,1),("king",6,0,0),("pawn",6,1,0),("bishop",2,2,0)]),
("Fernway","Quiet 63 days","",2,[("king",4,6,1),("pawn",3,5,1),("king",4,2,0)]),
("Orchard","Codex thinks","",0,[("king",6,7,1),("rook",5,7,1),("pawn",4,4,1),("king",3,0,0),("queen",3,3,0),("pawn",1,2,0)]),
("Tern","Claude thinks","",0,[("king",1,7,1),("bishop",3,3,1),("pawn",6,5,1),("king",6,0,0),("rook",4,0,0),("knight",2,2,0)])]
s=""
for i,(n,t,c,st,p) in enumerate(G):
    dy=[34,12,0,0,12,34][i]; op="1" if st==1 else ".5"
    s+=f'<button class="b {"on" if i==0 else ""}" style="margin-top:{dy}px"><span style="opacity:{op};display:block">{chess(168,p,"#E4EFE3","#5F9A80","#FBFFFA","#0B2A20")}</span><span class="n">{n}</span><span class="t {"y" if st==1 else ""}">{t}{" for "+c if c else ""}</span></button>'
A("Simul","01 Simul","Familjen+Grotesk:wght@400;500;600;700",
""".r{width:1440px;height:900px;background:#0E4636;color:#EAF5EC;font-family:'Familjen Grotesk',sans-serif;overflow:hidden;position:relative}
.top{display:flex;justify-content:space-between;align-items:baseline;padding:28px 56px 0}.top b{font-size:22px}.top span{font-size:16px;color:#B9D8C6}
.row{display:flex;justify-content:space-between;padding:22px 56px 0}.b{width:192px;padding:12px;text-align:left;border-radius:6px}.b.on{background:#17604A}
.n{display:block;font-weight:600;font-size:19px;margin-top:12px}.t{display:block;font-size:15px;color:#B9D8C6;margin-top:2px}.t.y{color:#FFC8A6}
.f{position:absolute;left:56px;right:56px;top:400px;bottom:0;display:grid;grid-template-columns:400px 1fr 330px;gap:56px;padding-top:40px;border-top:1px solid #2C745C}
h1{font-size:40px;line-height:1.1;letter-spacing:-.02em;margin:0 0 14px;font-weight:600;text-wrap:balance}p{font-size:18px;line-height:1.5;margin:0;color:#D3E8DA}
.m{display:grid;gap:8px;margin-top:26px}.m button{display:grid;grid-template-columns:44px 1fr;align-items:center;text-align:left;padding:13px 18px;background:#17604A;border-radius:6px;font-size:18px}.m button:first-child{background:#FF8A4C;color:#1C1006}.m i{font-style:normal;font-weight:700}
.g h2{font-size:18px;margin:0 0 12px;font-weight:600}.g ol{margin:0;padding:0;list-style:none;font-size:16px;line-height:1.4}.g li{display:grid;grid-template-columns:34px 1fr;padding:9px 0;border-bottom:1px solid #2C745C}.g li span{color:#B9D8C6;font-variant-numeric:tabular-nums}""",
f"""<div class="r"><div class="top"><b>Arbiter</b><span>Three boards wait for you. Two play on without you.</span></div><div class="row">{s}</div>
<div class="f"><div>{chess(400,G[0][4]+[("pawn",6,6,1),("pawn",1,1,0)],"#E4EFE3","#5F9A80","#FBFFFA","#0B2A20",[(5,3),(5,2)])}</div>
<div><h1>Harbor: keep tide data for 24 hours or 72?</h1><p>The phone can lose signal at sea. Longer storage is safer, but old tides can mislead.</p>
<div class="m"><button><i>a</i>72 hours, and show the age of the data</button><button><i>b</i>24 hours, then show nothing</button><button><i>c</i>Ask the builder why it matters</button></div></div>
<div class="g"><h2>The game so far</h2><ol><li><span>21</span>You chose files, not the live API</li><li><span>22</span>Codex cached 7 days of tides</li><li><span>23</span>Service worker cache failed, reverted</li><li><span>24</span>Reviewer found the storage limit</li></ol></div></div></div>""",
"One person plays many boards. You walk to each board that waits, make a move and leave. Best at: many projects at once. Risk: chess can feel like a contest with your own team.")
# 02 The Pass
T=[("Harbor","2 h","#fff",["ALLOW A PUSH","git push --force","branch tide-cache<br><br>Replaces 6 commits.<br>Old copy is on moss.<br>Frees 2 tasks"],"Codex, atlas",-1.2),("Kiln","40 min","#FBE98B",["CONTINUE OR STOP?","Round 2 is worse","than round 1"],"Claude, atlas",.8),("Lantern","9 min","#fff",["APPROVE A SPEC","LANTERN-FONT-SIZE","2 lines changed"],"Claude, moss",-.5),("Harbor","4 min","#F6C1C6",["REVIEW SPRINT 4","9 of 11 done","2 checks stale"],"Conductor",1.1)]
s="".join(f'<article class="k" style="background:{c};transform:rotate({r}deg)"><header><b>{n}</b><span>{t}</span></header><div class="l"><strong>{l[0]}</strong><br>{l[1]}<br>{l[2]}</div><footer>{w}</footer></article>' for n,t,c,l,w,r in T)
st=[("Builder","Codex","Cache 7 days of tides","18 min"),("Builder","Claude","Alert lead time","6 min"),("Reviewer","OpenCode","Map loader","11 min"),("Tester","agy","Units and rounding","2 min")]
s2="".join(f'<li><b>{a}</b><span>{b}</span><em>{c}</em><i>{d}</i></li>' for a,b,c,d in st)
A("The-Pass","02 The Pass","Overpass:wght@400;600;800;900&family=Overpass+Mono:wght@400;700",
""".r{width:1440px;height:900px;background:#C9D1D4;color:#15191B;font-family:Overpass,sans-serif;position:relative;overflow:hidden}
.rail{position:absolute;left:0;right:0;top:74px;height:34px;background:#8B979C;border-bottom:3px solid #6B777C;border-top:2px solid #E9EEEF}
.top{display:flex;justify-content:space-between;padding:24px 48px;font-size:18px}.top b{font-weight:900;font-size:22px}
.ks{position:absolute;top:92px;left:48px;right:48px;display:grid;grid-template-columns:400px 1fr 1fr 1fr;gap:28px;align-items:start}
.k{font-family:'Overpass Mono',monospace;padding:26px 24px 30px;min-height:270px;font-size:18px;line-height:1.45;box-shadow:0 10px 18px -8px rgba(30,40,45,.45);clip-path:polygon(0 0,100% 0,100% 97%,96% 100%,92% 97%,88% 100%,84% 97%,80% 100%,76% 97%,72% 100%,68% 97%,64% 100%,60% 97%,56% 100%,52% 97%,48% 100%,44% 97%,40% 100%,36% 97%,32% 100%,28% 97%,24% 100%,20% 97%,16% 100%,12% 97%,8% 100%,4% 97%,0 100%)}
.k header{display:flex;justify-content:space-between;border-bottom:2px dashed #15191B;padding-bottom:10px;margin-bottom:14px}.k header b{font-size:22px}.k footer{margin-top:18px;font-size:15px}.k:first-child{min-height:392px;font-size:21px}.k:first-child header b{font-size:30px}.k:first-child header span{color:#B3121B;font-weight:700}
.act{position:absolute;left:48px;top:512px;width:400px;display:grid;gap:10px}.act button{height:58px;font-weight:800;font-size:20px;border-radius:5px;background:#fff;border:2px solid #15191B}.act button:first-child{background:#B3121B;color:#fff;border-color:#B3121B}
.st{position:absolute;left:504px;right:48px;top:452px}.st h2{font-size:26px;font-weight:800;margin:0 0 10px}.st ul{list-style:none;margin:0;padding:0}.st li{display:grid;grid-template-columns:130px 130px 1fr 80px;align-items:center;height:62px;border-top:2px solid #98A4A9;font-size:19px}.st em{font-style:normal}.st i{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}.st li span{color:#3E494E}
.sp{position:absolute;left:0;right:0;bottom:0;height:118px;background:#22292C;color:#E9EEEF;display:flex;align-items:center;gap:64px;padding:0 48px;font-size:19px}.sp b{font-size:40px;font-weight:900;margin-right:12px;vertical-align:-5px}""",
f"""<div class="r"><div class="top"><b>Arbiter</b><span>Four tickets are up. Oldest first.</span></div><div class="rail"></div><div class="ks">{s}</div>
<div class="act"><button>Allow once</button><button>Always allow on this branch</button><button>Send it back</button></div>
<section class="st"><h2>On the stove</h2><ul>{s2}</ul></section>
<div class="sp"><span><b>14</b>sent out today</span><span><b>2</b>came back from review</span><span><b>1</b>station off: quarry is asleep</span></div></div>""",
"A kitchen pass. Work hangs as tickets, oldest first, and nothing leaves without your call. Best at: speed and order. Risk: tickets hold little text, so long decisions need a second view.")
# 03 Open Line
A("Open-Line","03 Open Line","Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,700",
""".r{width:1440px;height:900px;background:#E6E2FF;color:#21104F;font-family:'Bricolage Grotesque',sans-serif;display:grid;grid-template-columns:1fr 372px;overflow:hidden}
.c{padding:36px 72px 0 72px;display:flex;flex-direction:column}.c>b{font-size:20px}.q{margin-top:auto;display:grid;gap:26px;padding-bottom:28px}
.a{font-size:29px;line-height:1.28;max-width:800px;letter-spacing:-.01em;margin:0}.u{justify-self:end;font-size:21px;line-height:1.4;background:#21104F;color:#fff;padding:16px 22px;border-radius:22px 22px 4px 22px;max-width:520px;margin:0}
.o{display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:800px}.o button{background:#fff;border-radius:18px;padding:22px;text-align:left}.o strong{display:block;font-size:24px;margin-bottom:6px}.o span{font-size:17px;line-height:1.4;color:#4A3A7C;display:block}
.d{max-width:800px;display:flex;align-items:center;gap:18px;font-size:18px}.d mark{background:#FFC24A;color:#21104F;padding:5px 12px;border-radius:99px;font-weight:700}
.in{display:flex;gap:12px;padding:0 0 34px}.in input{flex:1;height:64px;border:2px solid #21104F;background:#fff;border-radius:32px;font:inherit;font-size:20px;padding:0 28px;color:#21104F}.in input::placeholder{color:#5F5290}.in button{height:64px;padding:0 32px;border-radius:32px;background:#FFC24A;font-weight:700;font-size:20px}
.p{background:#21104F;color:#EDE8FF;padding:36px 32px}.p h2{font-size:20px;margin:0 0 18px}.w{display:grid;grid-template-columns:52px 1fr;gap:14px;padding:15px 0;border-top:1px solid #47338A;text-align:left;width:100%}.w b{display:block;font-size:18px}.w span span{font-size:16px;color:#C6BAF2;line-height:1.35;display:block}.f{width:52px;height:52px;border-radius:50%}""",
"""<div class="r"><section class="c"><b>Arbiter</b><div class="q"><p class="u">Where are we on Harbor?</p>
<p class="a">Nine of eleven tasks are done. Tides now load without a signal. One choice stops the last two: how long do we keep old tide data?</p>
<div class="o"><button><strong>72 hours</strong><span>Safer at sea. We show the age of the data.</span></button><button><strong>24 hours</strong><span>Never misleading. Blank after a day offline.</span></button></div>
<p class="u">72. But make the age really obvious.</p>
<p class="a">Done. I added “obvious age label” to the spec and gave it to Claude on moss. Codex continues with the cache.</p>
<div class="d"><mark>2 more wait</mark><span>Kiln asks to stop round 2. Lantern has a spec to approve.</span></div></div>
<div class="in"><input aria-label="Message to Arbiter" placeholder="Say anything, or name a worker to talk to it directly"><button>Send</button></div></section>
<aside class="p"><h2>On the line</h2>
<button class="w"><span class="f" style="background:#FFC24A"></span><span><b>Conductor</b><span>Listening to you</span></span></button>
<button class="w"><span class="f" style="background:#7FD8BE"></span><span><b>Codex, builder</b><span>Writing the tide cache on atlas</span></span></button>
<button class="w"><span class="f" style="background:#FF9B85"></span><span><b>Claude, builder</b><span>Starting the age label on moss</span></span></button>
<button class="w"><span class="f" style="background:#8FB8FF"></span><span><b>OpenCode, reviewer</b><span>Reading the map loader on pebble</span></span></button>
<button class="w"><span class="f" style="background:#6B5AA6"></span><span><b>agy, tester</b><span>Waiting for quarry to wake</span></span></button></aside></div>""",
"The conversation is the product. Choices appear inside it, and every worker is one tap away. Best at: how you want to work, talking to the conductor. Risk: a chat hides the whole picture.")
# 04 Night Line
def stn(x,y,t,dx=0,dy=-20,an="middle",done=1): return f'<circle cx="{x}" cy="{y}" r="8" fill="{"#F4F7FF" if done else "#0E1D3F"}" stroke="#F4F7FF" stroke-width="4"></circle><text x="{x+dx}" y="{y+dy}" text-anchor="{an}" fill="#DCE5FF" font-size="16">{t}</text>'
def inter(x,y,t,dx,dy,an="start"): return f'<circle cx="{x}" cy="{y}" r="24" fill="#F4F7FF"></circle><circle cx="{x}" cy="{y}" r="13" fill="#0E1D3F"></circle><text x="{x+dx}" y="{y+dy}" text-anchor="{an}" fill="#fff" font-size="21" font-weight="800">{t}</text>'
def train(x,y,t,c,a=0): return f'<g transform="translate({x} {y}) rotate({a})"><rect x="-42" y="-15" width="84" height="30" rx="8" fill="#F4F7FF"></rect><text x="0" y="6" text-anchor="middle" font-size="15" font-weight="800" fill="#0E1D3F">{t}</text></g>'
m='<svg width="1440" height="900" viewBox="0 0 1440 900" role="img" aria-label="Map of four projects as lines" style="position:absolute;inset:0" font-family="Overpass">'
for c,d in [("#F0433A","M70 250H330L500 420H980"),("#3F7BFF","M70 560H330L470 420H640L800 260H980"),("#FFB000","M200 820V700L330 570H610L760 720H980"),("#1FB36B","M560 110V250L720 410V620L820 720")]: m+=f'<path d="{d}" fill="none" stroke="{c}" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"></path>'
m+=stn(130,250,"Units")+stn(240,250,"Tide files")+stn(385,305,"Cache",18,-6,"start")+stn(860,420,"Alerts",0,-20,"middle",0)+stn(960,420,"Release",0,-20,"middle",0)
m+=stn(130,560,"Reader")+stn(240,560,"Fonts",0,-20)+stn(720,340,"Themes",20,6,"start",0)+stn(900,260,"Sync",0,-20,"middle",0)
m+=stn(200,760,"Data",22,6,"start")+stn(430,570,"Round 1",0,34)+stn(880,720,"Round 3",0,-22,"middle",0)
m+=stn(560,170,"Pages",22,6,"start")+stn(720,520,"Search",22,6,"start")
m+=inter(485,420,"Keep 24 or 72 h?",16,58,"start")+inter(660,620,"Stop round 2?",-34,34,"end")+inter(640,420,"",0,0)
m=m.replace('<circle cx="640" cy="420" r="24" fill="#F4F7FF"></circle><circle cx="640" cy="420" r="13" fill="#0E1D3F"></circle><text x="640" y="420" text-anchor="start" fill="#fff" font-size="21" font-weight="800"></text>',stn(570,420,"",0,0))
m+=train(330,250,"Codex","")+train(770,420,"Claude","")+train(330,560,"agy","")+"</svg>"
A("Night-Line","04 Night Line","Overpass:wght@400;600;700;800",
""".r{width:1440px;height:900px;background:#0E1D3F;color:#fff;font-family:Overpass,sans-serif;position:relative;overflow:hidden}.h{position:absolute;left:56px;top:36px;font-size:24px;font-weight:800;z-index:1}
.k{position:absolute;left:1040px;top:0;bottom:0;right:0;background:#F4F7FF;color:#0E1D3F;padding:44px 40px;display:flex;flex-direction:column}
.k h1{font-size:36px;line-height:1.12;margin:0 0 14px;font-weight:800;letter-spacing:-.015em}.k p{font-size:18px;line-height:1.5;margin:0 0 22px;color:#33426B}
.k button{display:flex;align-items:center;gap:16px;width:100%;text-align:left;padding:16px 0;border-top:2px solid #C9D3EE;font-size:19px;font-weight:700}.k button span{flex:none;width:34px;height:14px;border-radius:7px}
.ln{margin-top:auto;display:grid;gap:12px;font-size:17px}.ln div{display:grid;grid-template-columns:34px 1fr auto;gap:14px;align-items:center}.ln i{height:14px;border-radius:7px}""",
f"""<div class="r"><div class="h">Arbiter</div>{m}<aside class="k"><h1>Harbor and Lantern both stop here</h1><p>They share one storage rule. Your answer opens the track for both lines.</p>
<button><span style="background:#F0433A"></span>Keep data for 72 hours</button><button><span style="background:#3F7BFF"></span>Keep data for 24 hours</button><button><span style="background:#8C9BC4"></span>Let each line choose</button>
<div class="ln"><div><i style="background:#F0433A"></i><b>Harbor</b><span>Waits for you</span></div><div><i style="background:#3F7BFF"></i><b>Lantern</b><span>Waits for you</span></div><div><i style="background:#FFB000"></i><b>Kiln</b><span>Waits for you</span></div><div><i style="background:#1FB36B"></i><b>Fernway</b><span>Good service</span></div></div></aside></div>""",
"Projects are lines, tasks are stations and agents are trains. Your decisions are the interchanges. Best at: showing that one answer unblocks two projects. Risk: a real map needs careful automatic layout.")
# 05 Full Score
import math, re
def staff(y): return "".join(f'<path d="M190 {y+i*11}H1384" stroke="#8D6A80" stroke-width="1"></path>' for i in range(5))
def note(x,y,up=1,open_=0): return f'<ellipse cx="{x}" cy="{y}" rx="8.5" ry="6.4" transform="rotate(-20 {x} {y})" fill="{"#F8E6EC" if open_ else "#35122B"}" stroke="#35122B" stroke-width="2.4"></ellipse><path d="M{x+8 if up else x-8} {y}v{-42 if up else 42}" stroke="#35122B" stroke-width="2.4"></path>'
def beam(xs,ys):
    t=lambda x: ys[0]-46+(ys[-1]-ys[0])*(x-xs[0])/(xs[-1]-xs[0])
    return "".join(re.sub(r"v-42",f"V{t(x):.0f}",note(x,y)) for x,y in zip(xs,ys))+f'<path d="M{xs[0]+7} {ys[0]-43}L{xs[-1]+9} {ys[-1]-43}" stroke="#35122B" stroke-width="8"></path>'
S=[("Spec writer","Claude"),("Builder","Codex"),("Builder","Claude"),("Reviewer","OpenCode"),("Tester","agy")]
v='<svg width="1440" height="620" viewBox="0 0 1440 620" role="img" aria-label="Work of five agents through the day, as a score" style="position:absolute;left:0;top:128px" font-family="Alegreya Sans">'
for i,(a,b) in enumerate(S):
    y=40+i*112; v+=staff(y)+f'<text x="56" y="{y+20}" font-size="19" font-weight="700" fill="#35122B">{a}</text><text x="56" y="{y+42}" font-size="17" fill="#74485F">{b}</text>'
for x,t in [(190,"9:00"),(430,"10:00"),(670,"11:00"),(910,"12:00"),(1150,"13:00"),(1384,"")]: v+=f'<path d="M{x} 40V532" stroke="#35122B" stroke-width="{3 if x in(190,1384) else 1.3}"></path><text x="{x+6}" y="556" font-size="16" fill="#74485F">{t}</text>'
v+=beam([230,275,320,365],[84,73,84,73])+note(470,84)+note(560,73)+beam([230,262,294,326,358],[196,185,174,185,163])+beam([470,510,550,590],[174,163,174,152])+beam([710,750,790,830],[163,152,163,174])+note(480,298)+beam([720,760,800],[309,298,287])+note(870,276)
v+=beam([700,745,790],[410,399,410])+note(950,398,1,1)+note(960,298,1,1)+beam([950,1000,1050],[522,511,500])
rest=lambda x,y: f'<rect x="{x}" y="{y+11}" width="22" height="8" fill="#35122B"></rect>'
v+=rest(290,264)+rest(290,376)+rest(540,376)+rest(290,488)+rest(540,488)+rest(780,488)
v+='<rect x="926" y="132" width="212" height="92" fill="#E8432E" opacity=".14"></rect><path d="M1000 150a34 34 0 0 1 68 0" fill="none" stroke="#C42F1C" stroke-width="6"></path><circle cx="1034" cy="146" r="6" fill="#C42F1C"></circle><path d="M910 24V540" stroke="#C42F1C" stroke-width="3"></path></svg>'
A("Full-Score","05 Full Score","Old+Standard+TT:ital,wght@0,400;0,700;1,400&family=Alegreya+Sans:wght@400;500;700",
""".r{width:1440px;height:900px;background:#F8E6EC;color:#35122B;font-family:'Alegreya Sans',sans-serif;position:relative;overflow:hidden}
h1{position:absolute;left:56px;top:26px;margin:0;font:400 46px 'Old Standard TT',serif;letter-spacing:-.01em}.t{position:absolute;right:56px;top:44px;font:italic 24px 'Old Standard TT',serif}
.q{position:absolute;left:0;right:0;bottom:0;height:178px;background:#35122B;color:#FCEFF3;display:grid;grid-template-columns:1fr auto;gap:48px;align-items:center;padding:0 56px}.q h2{font:400 34px/1.15 'Old Standard TT',serif;margin:0 0 8px}.q p{margin:0;font-size:19px;color:#E9C9D6}
.b{display:flex;gap:12px}.b button{height:60px;padding:0 26px;border-radius:30px;font-size:19px;font-weight:700;border:2px solid #E9C9D6}.b button:first-child{background:#FF6A50;border-color:#FF6A50;color:#2A0A12}""",
f"""<div class="r"><h1>Harbor, fourth sprint</h1><div class="t">lively, with 2 bars to go</div>{v}
<div class="q"><div><h2>Codex holds here until you answer</h2><p>Keep tide data for 24 hours or 72? The other four parts play on.</p></div><div class="b"><button>72 hours</button><button>24 hours</button><button>Hear the reasons</button></div></div></div>""",
"You are the conductor’s conductor. Each agent has a staff, notes are finished steps, and a fermata marks where one holds for you. Best at: seeing who works, rests or waits. Risk: only people who like scores will read it quickly.")
