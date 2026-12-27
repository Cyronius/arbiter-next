import json, pathlib, datetime
from kit import C
import a1, a2, a3, a4
from k import K
from t import T
DROP=['Overprint-Board', 'Chrysalis-Board', 'Record-Shop-Board', 'Stacks-Board']
POS={'Stained-Glass-Board': (0, 0), 'Moonrise-Board': (1540, 0), 'Ember-Board': (3080, 0), 'Overworld-Board': (0, 1560), 'Fog-Board': (1540, 1560), 'E-Paper-Board': (3080, 1560)}
assert len(C)==20
out=pathlib.Path(__file__).resolve().parent.parent/"project"; out.mkdir(exist_ok=True)
boards,order,notes={}, [], {}
for i,c in enumerate(C+K+T):
    if c["slug"] in DROP: continue
    w,h=c.get("w",1440),c.get("h",900)
    f="Main.dc.html" if i==0 else c["slug"]+".dc.html"
    fam="".join(f'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family={c["fonts"]}&amp;display=swap">'.replace("&family","&amp;family"))
    (out/f).write_text(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{c["title"]}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{fam}
<style>
body{{margin:0}}
*{{box-sizing:border-box}}
button{{font:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}}
button:focus-visible,a:focus-visible,input:focus-visible{{outline:3px solid currentColor;outline-offset:3px}}
{c["css"]}
</style>
</helmet>
{c["body"]}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
''',encoding="utf-8",newline="\n")
    pg={}
    if i<20: x,y=(i%4)*1540,(i//4)*1240
    elif i>=27:
        pg={"page":"themes"}; x,y=POS[c["slug"]]
    else:
        j=i-20; pg={"page":"kanban"}; x,y=[(0,0),(1540,0),(3080,0),(0,1240),(1540,1240),(2030,1240),(3570,1240)][j]
    boards[f]=dict(x=x,y=y,w=w,h=h,title=c["title"],**pg); order.append(f)
    notes["n%02d"%(i+1)]=dict(x=x,y=y+940,w=min(760,w),size="m",fill="gray",text=c["note"],**pg)
notes["title"]=dict(x=0,y=-300,kind="title1",maxW=6060,text="Arbiter: 20 concepts, with invented projects and numbers")
notes["t1"]=dict(x=0,y=-300,kind="title1",maxW=4520,text="Dark themes",page="themes")
notes["t2"]=dict(x=0,y=1260,kind="title1",maxW=4520,text="Light themes",page="themes")
notes["ktitle"]=dict(x=0,y=-300,kind="title1",maxW=4520,text="Kanban boards: the same 21 cards, six ways",page="kanban")
(out/"canvas.json").write_text(json.dumps(dict(v=3,createdOnFiles=dict(v=1,at=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")),title="Arbiter: 20 concepts",launch=dict(view="canvas",page="themes"),pages=[dict(id="concepts",name="First 20 concepts"),dict(id="kanban",name="Kanban boards"),dict(id="themes",name="New themes")],boards=boards,order=order,notes=notes,designSystems=[]),indent=1),encoding="utf-8")
print(len(order),"files", sum(p.stat().st_size for p in out.iterdir())//1024,"KB")
