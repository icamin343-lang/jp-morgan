import json,math,time,urllib.parse,urllib.request,os
C={"tokyo":(139.731,35.6735,13),"osaka":(135.500,34.680,8.6),"kyoto":(135.765,35.006,5.5),"fukuoka":(130.399,33.590,5.5),"nagoya":(136.935,35.150,11)}
os.makedirs("osm",exist_ok=True)
for k,(x,y,km) in C.items():
    dy=km/2/111*1.04; dx=dy/math.cos(math.radians(y)); b=f"{y-dy:.5f},{x-dx:.5f},{y+dy:.5f},{x+dx:.5f}"
    q=f'''[out:json][timeout:120];(
way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"]({b});
way["railway"~"^(rail|subway)$"]["service"!~"."]({b});
way["natural"="water"]({b});relation["natural"="water"]({b});way["waterway"~"^(river|canal)$"]({b});way["natural"="coastline"]({b});
way["leisure"="park"]({b});relation["leisure"="park"]({b});way["leisure"="garden"]({b});
);out geom qt;'''
    for t in range(5):
        try:
            u=["https://overpass-api.de/api/interpreter","https://overpass.private.coffee/api/interpreter"][t%2]
            r=urllib.request.Request(u,data=urllib.parse.urlencode({"data":q}).encode(),headers={"User-Agent":"kirakira-jp.shop store map (one-time)"})
            d=json.load(urllib.request.urlopen(r,timeout=180)); json.dump(d,open(f"osm/{k}.json","w")); print(k,len(d["elements"])); break
        except Exception as e: print(k,t,e); time.sleep(20)
    time.sleep(8)

import zlib,base64
def cls(t):
    h=t.get("highway"); r=t.get("railway")
    H={"motorway":"m","trunk":"a","primary":"a","secondary":"b","tertiary":"c"}
    if h in H and not t.get("natural") and not t.get("leisure"): return H[h]
    if r in ("rail","subway"): return "u" if r=="subway" or t.get("tunnel")=="yes" else "r"
    if t.get("natural")=="coastline": return "k"
    if t.get("natural")=="water": return "w"
    if t.get("waterway"): return "l"
    return "p"
def simp(P,e):
    if len(P)<3: return P
    a,b=P[0],P[-1]; L=math.hypot(b[0]-a[0],b[1]-a[1]) or 1e-9; m=0;j=0
    for i in range(1,len(P)-1):
        d=abs((b[0]-a[0])*(a[1]-P[i][1])-(a[0]-P[i][0])*(b[1]-a[1]))/L if a!=b else math.hypot(P[i][0]-a[0],P[i][1]-a[1])
        if d>m: m,j=d,i
    return simp(P[:j+1],e)[:-1]+simp(P[j:],e) if m>e else [a,b]
import sys; sys.setrecursionlimit(9999)
out={}
for k,(x,y,km) in C.items():
    d=json.load(open(f"osm/{k}.json")); S=1000/km; cx=math.cos(math.radians(y))*111.32
    pr=lambda g:[(500+(q["lon"]-x)*cx*S,500-(q["lat"]-y)*110.95*S) for q in g if q]
    O=[]
    for e in d["elements"]:
        t=e.get("tags",{}); c=cls(t); gs=[]
        if e["type"]=="way" and e.get("geometry"): gs=[("",e["geometry"])]
        elif e["type"]=="relation": gs=[(m.get("role") or "outer",m["geometry"]) for m in e["members"] if m.get("geometry")]
        for role,g in gs:
            P=simp(pr(g),.55 if c in "wkpl" else .8); P=[(round(a),round(b)) for a,b in P]
            P=[q for i,q in enumerate(P) if i==0 or q!=P[i-1]]
            if len(P)<2: continue
            f=[P[0][0],P[0][1]]
            for i in range(1,len(P)): f+=[P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]]
            O.append([c,role[:1],e["id"],t.get("name","") if c in "ru" else "",f])
    out[k]=O; print("SZ",k,len(O))
z=base64.b64encode(zlib.compress(json.dumps(out,ensure_ascii=False,separators=(",",":")).encode(),9)).decode(); print("LEN",len(z))
for i in range(0,len(z),8000): print("ZZ|%05d|%s"%(i//8000,z[i:i+8000]))
