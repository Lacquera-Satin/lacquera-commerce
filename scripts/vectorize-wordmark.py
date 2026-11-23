"""Trace the supplied black/white wordmark to resolution-independent SVG contours."""
from pathlib import Path
from PIL import Image
import numpy as np
import sys
source=Path(sys.argv[1]);out=Path(sys.argv[2]);im=Image.open(source).convert('L');mask=np.array(im)<128
ys,xs=np.nonzero(mask);x0,x1,y0,y1=int(xs.min()),int(xs.max()+1),int(ys.min()),int(ys.max()+1);mask=mask[y0:y1,x0:x1];h,w=mask.shape
edges={}
def add(a,b):edges.setdefault(a,[]).append(b)
for y,x in zip(*np.nonzero(mask)):
 x=int(x);y=int(y)
 if y==0 or not mask[y-1,x]:add((x,y),(x+1,y))
 if x==w-1 or not mask[y,x+1]:add((x+1,y),(x+1,y+1))
 if y==h-1 or not mask[y+1,x]:add((x+1,y+1),(x,y+1))
 if x==0 or not mask[y,x-1]:add((x,y+1),(x,y))
def simplify(points,eps=.45):
 if len(points)<3:return points
 p=np.array(points,float);a=p[0];b=p[-1];ab=b-a
 d=np.abs(ab[0]*(p[:,1]-a[1])-ab[1]*(p[:,0]-a[0]))/(np.linalg.norm(ab) or 1);i=int(d.argmax())
 if d[i]>eps:return simplify(points[:i+1],eps)[:-1]+simplify(points[i:],eps)
 return [points[0],points[-1]]
paths=[]
while edges:
 first=next(iter(edges));p=first;line=[]
 while True:
  line.append(p);choices=edges[p];q=choices.pop()
  if not choices:del edges[p]
  p=q
  if p==first:break
 if len(line)<8:continue
 far=max(range(len(line)),key=lambda i:(line[i][0]-line[0][0])**2+(line[i][1]-line[0][1])**2)
 poly=simplify(line[:far+1])+simplify(line[far:]+[line[0]])[1:]
 paths.append('M'+'L'.join(f'{x},{y}' for x,y in poly)+'Z')
body='<path fill-rule="evenodd" d="'+''.join(paths)+'"/>'
out.mkdir(parents=True,exist_ok=True)
for name,color in [('lacquera-wordmark','#17243b'),('lacquera-wordmark-light','#f4f0e7'),('lacquera-wordmark-paper','#ffffff')]:
 (out/(name+'.svg')).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" fill="{color}" role="img" aria-labelledby="title"><title id="title">Lacquera</title>'+body+'</svg>\n')
print(f'Traced {len(paths)} contours to {w} × {h} SVG; {len(body)} bytes per mark.')
