t=open('/home/claude/jp-design/site/template.html').read()
d='/home/claude/jp-design/project/'
p=open(d+'products.json').read(); s=open(d+'stores.json').read(); f=open(d+'fx.json').read()
sbjs=open('/home/claude/jp-design/site/supabase.umd.js').read()
t=t.replace('/*__SUPABASE__*/',sbjs)
t=t.replace('/*__PRODUCTS__*/null',p.replace('</','<\\/')).replace('/*__STORES__*/null',s.replace('</','<\\/')).replace('/*__FX__*/null',f)
import markdown, json as _j
_lg=open('/home/claude/jp-design/project/legal.md').read()
_parts={}
for blk in _lg.split('@@')[1:]:
    k,body=blk.split('\n',1); _parts[k.strip()]=markdown.markdown(body, extensions=['tables'])
t=t.replace('/*__LEGAL__*/null', _j.dumps(_parts, ensure_ascii=False).replace('</','<\\/'))
import os, base64 as _b64, re as _re, shutil
_ld='/home/claude/jp-design/project/logos'; _lg={}
if os.path.isdir(_ld):
    _mt={'svg':'image/svg+xml','png':'image/png','webp':'image/webp','jpg':'image/jpeg','jpeg':'image/jpeg'}
    for _f in sorted(os.listdir(_ld)):
        _n,_, _e=_f.rpartition('.'); _e=_e.lower()
        if _e in _mt and _n:
            _k=_re.sub(r'[^0-9a-z]+','-',_n.lower()).strip('-'); os.makedirs('/home/claude/jp-design/site/img/logo',exist_ok=True); shutil.copyfile(os.path.join(_ld,_f),'/home/claude/jp-design/site/img/logo/'+_k+'.'+_e); _lg[_k]='img/logo/'+_k+'.'+_e
t=t.replace('/*__LOGOS__*/{}', _j.dumps(_lg))
open('/home/claude/jp-design/site/index.html','w').write(t)
_cd='/home/claude/jp-design/project/catimg'; _ci={}
if os.path.isdir(_cd):
    for _f in sorted(os.listdir(_cd)):
        _n,_,_e=_f.rpartition('.'); _e=_e.lower()
        if _e in ('jpg','jpeg','webp','png') and _n:
            os.makedirs('/home/claude/jp-design/site/img/cat',exist_ok=True); shutil.copyfile(os.path.join(_cd,_f),'/home/claude/jp-design/site/img/cat/'+_n+'.'+_e); _ci[_n]='img/cat/'+_n+'.'+_e
t=open('/home/claude/jp-design/site/index.html').read().replace('/*__CATIMG__*/{}', _j.dumps(_ci))
open('/home/claude/jp-design/site/index.html','w').write(t)
# keep live data files next to index.html in sync (the page re-fetches them at load)
import shutil
for _n in ('products.json','stores.json','fx.json'):
    shutil.copyfile('/home/claude/jp-design/project/'+_n, '/home/claude/jp-design/site/'+_n)

shutil.copyfile('/home/claude/jp-design/project/static/og.png','/home/claude/jp-design/site/og.png')
