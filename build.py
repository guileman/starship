import base64, os
root=os.path.dirname(os.path.abspath(__file__))
rd=lambda p: open(os.path.join(root,p)).read()
b64=lambda p: base64.b64encode(open(os.path.join(root,p),'rb').read()).decode()
html=rd('src/part-head.html')+rd('src/part-mid.js')+rd('src/part-tail.js')+'\n</script>\n</body>\n</html>\n'
html=html.replace('// __SIM_CORE__', rd('src/sim-core.js')).replace('// __BOOSTER_CORE__', rd('src/booster-core.js'))
html=html.replace('__COVER_B64__', b64('assets/portada.jpg')).replace('__GLB_B64__', b64('assets/starbase_model.glb')).replace('__BOOSTER_B64__', b64('assets/booster_model.glb'))
html=html.replace('__TOWER_B64__', b64('assets/tower_detail.glb')).replace('__SUC_B64__', b64('assets/suelos_col.webp')).replace('__SUN_B64__', b64('assets/suelos_nor.webp')).replace('__AOV_B64__', b64('assets/ao_base.bin')).replace('__AOG_B64__', b64('assets/ao_suelo.webp'))
html=html.replace('__SHIPENG_B64__', b64('assets/ship_engines.glb')).replace('__BOOSTERENG_B64__', b64('assets/booster_engines.glb'))
for _k in ('SHIP','BOOSTER','BOTH'): html=html.replace('__TH_%s__'%_k, b64('assets/thumb_%s.webp'%_k.lower()))
import json
_fr=json.load(open(os.path.join(root,'assets/voz/frases.json')))
_clips={f: b64('assets/voz/%02d.ogg'%i) for i,f in enumerate(_fr)}
html=html.replace('"__VOICE_CLIPS__"', json.dumps(_clips, ensure_ascii=False))
open(os.path.join(root,'index.html'),'w').write(html)
print('index.html', round(len(html)/1e6,2), 'MB')
