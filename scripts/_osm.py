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
