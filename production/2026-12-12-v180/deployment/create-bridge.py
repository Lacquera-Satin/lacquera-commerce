from pathlib import Path
import json,hashlib,difflib
root=Path(__file__).resolve().parents[1];out=root/'generated'
text=lambda p:p.read_text(encoding='utf-8').replace('\r\n','\n')
baseline={p.name:text(p)for p in(root/'baseline').glob('*')if p.name in ['worker.js','sticker-entry.mjs','sticker-routing.mjs','operations-static.mjs','order-model.mjs','order-email.mjs','order-operations.mjs','cotton-static.mjs','sticker-catalog.mjs','sticker-storefront.mjs','storefront-base.mjs']}
modules={p.name:text(p)for p in out.glob('*')if p.suffix in ['.mjs','.js']}
old=baseline['worker.js'].splitlines(keepends=True);new=modules['worker.js'].splitlines(keepends=True)
delta=[{'start':a,'end':b,'text':''.join(new[c:d])}for tag,a,b,c,d in difflib.SequenceMatcher(None,old,new,autojunk=False).get_opcodes()if tag!='equal']
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
bridge={'baseline':{k:sha(v)for k,v in baseline.items()},'delta':delta,'modules':{k:v for k,v in modules.items()if k!='worker.js' and v!=baseline.get(k)},'workerSha256':sha(modules['worker.js']),'workerLength':len(modules['worker.js']),'migration':text(out/'release.sql'),'manifest':{k:{'sha256':sha(v),'bytes':len(v.encode())}for k,v in modules.items()}}
(out/'upload-bridge.json').write_text(json.dumps(bridge,ensure_ascii=False),encoding='utf-8')
(out/'module-manifest.json').write_text(json.dumps(bridge['manifest'],indent=2),encoding='utf-8')
print(json.dumps({'modules':len(modules),'bridgeCharacters':len(json.dumps(bridge,ensure_ascii=False)),'workerSha256':bridge['workerSha256']}))
