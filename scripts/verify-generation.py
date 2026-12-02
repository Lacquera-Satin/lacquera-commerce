"""Rebuild the site twice in a disposable copy; require successful, repeatable output."""
from pathlib import Path
import tempfile,shutil,subprocess,sys,hashlib,json
ROOT=Path(__file__).resolve().parent.parent
steps=['build-commerce.py','build-cotton-review.py','refine-studio.py','build-portable.py','build-showroom.py','english-interface.py','build-redesign.py','apply-v41.py','build-editorial-content.py']
with tempfile.TemporaryDirectory(prefix='lacquera-generation-') as name:
 root=Path(name)
 for folder in ['public','scripts','snippets','docs','server','migrations','content']:
  shutil.copytree(ROOT/folder,root/folder,ignore=shutil.ignore_patterns('__pycache__','.DS_Store'))
 for path in ROOT.iterdir():
  if path.is_file()and path.suffix in ['.json','.jsonc']:shutil.copy2(path,root/path.name)
 def build():
  for step in steps:
   r=subprocess.run([sys.executable,str(root/'scripts'/step)],cwd=root,capture_output=True,text=True)
   assert r.returncode==0,step+' failed:\n'+r.stderr[-1600:]
  return {str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for p in (root/'public').rglob('*')if p.is_file()and p.suffix in ['.html','.js','.css','.json','.xml','.txt']}
 first=build();first_home=(root/'public/index.html').read_text();second=build();second_home=(root/'public/index.html').read_text();changed=[name for name in first if first[name]!=second.get(name)]
 if changed:
  i=0
  while i<min(len(first_home),len(second_home))and first_home[i]==second_home[i]:i+=1
  print('First home difference at',i,'first:',repr(first_home[max(0,i-120):i+700]),'second:',repr(second_home[max(0,i-120):i+700]))
 assert not changed,'Generated output is not repeatable: '+', '.join(changed[:12])
 for script in ['verify-redesign.py','verify-showroom.py']:
  r=subprocess.run([sys.executable,str(root/'scripts'/script)],cwd=root,capture_output=True,text=True)
  assert r.returncode==0,script+':\n'+r.stdout[-2500:]+r.stderr[-500:]
 print('PASS: complete9-stage content pipeline twice, deterministic'+str(len(first))+' generated assets; route/SEO/form/legal/business checks pass in disposable copy.')
