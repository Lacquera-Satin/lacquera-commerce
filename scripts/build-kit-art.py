"""An original vector presentation illustration; photographs remain separate references."""
from pathlib import Path
import xml.etree.ElementTree as ET
root=Path(__file__).resolve().parent.parent;public=root/'public'
mark=ET.fromstring((public/'brand/lacquera-wordmark.svg').read_text());path=''.join(ET.tostring(x,encoding='unicode').replace('ns0:','').replace(':ns0','') for x in mark if x.tag.endswith('path'))
crane=ET.fromstring((public/'icons/crane-blue.svg').read_text());crane_body=''.join(ET.tostring(x,encoding='unicode').replace('ns0:','').replace(':ns0','') for x in crane if not x.tag.endswith('title'))
s='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" role="img" aria-labelledby="title desc"><title id="title">Lacquera sample kit presentation</title><desc id="desc">Illustrated navy sample folder with cotton cards and finish references. Exact physical kit contents vary.</desc><defs>
<linearGradient id="paper" x2=".8" y2="1"><stop stop-color="#fffdf8"/><stop offset="1" stop-color="#e6e0d3"/></linearGradient><linearGradient id="navy" x2=".9" y2="1"><stop stop-color="#263650"/><stop offset="1" stop-color="#111e35"/></linearGradient><linearGradient id="foil"><stop stop-color="#a18a58"/><stop offset=".5" stop-color="#e3d6ad"/><stop offset="1" stop-color="#b99e67"/></linearGradient><filter id="shadow" x="-40%" y="-50%" width="190%" height="220%"><feDropShadow dx="5" dy="22" stdDeviation="17" flood-color="#17243b" flood-opacity=".19"/></filter><filter id="texture"><feTurbulence baseFrequency=".7" numOctaves="2" seed="8" result="grain"/><feColorMatrix in="grain" type="saturate" values="0"/><feBlend in="SourceGraphic" mode="soft-light"/></filter><g id="mark">'''+path+'''</g><g id="crane">'''+crane_body+'''</g></defs>
<rect width="1000" height="800" fill="#eeede7"/><ellipse cx="535" cy="669" rx="355" ry="49" fill="#132037" opacity=".06"/>
<g transform="translate(169 169) rotate(-13 300 240)" filter="url(#shadow)">
 <path d="M12 230L587 230L587 526L12 526Z" fill="#a99c81"/><rect x="0" y="216" width="580" height="304" rx="5" fill="url(#navy)"/><path d="M3 475H578" stroke="#54708d" opacity=".4"/>
 <use href="#mark" transform="translate(121 344) scale(.17)" fill="#eae3d2"/>
 <text x="292" y="435" text-anchor="middle" fill="#b6c0d0" font-size="12" letter-spacing="4" font-family="Arial,sans-serif">PAPER / INK / IMPRESSION</text>
 <path d="M256 470H328" stroke="#bda77b" stroke-width="1"/>
</g>
<g transform="translate(174 144) rotate(-23 140 115)" filter="url(#shadow)">
 <rect x="5" y="8" width="290" height="194" rx="3" fill="#cec9bd"/><rect width="290" height="194" rx="3" fill="url(#paper)"/>
 <use href="#crane" transform="translate(111 40) scale(.11)" fill="#17243b"/>
 <use href="#mark" transform="translate(49 119) scale(.099)" fill="#17243b"/>
 <path d="M99 160H191" stroke="#a9a28c" stroke-width=".8"/>
</g>
<g transform="translate(472 104) rotate(9 135 100)" filter="url(#shadow)">
 <rect x="5" y="9" width="286" height="193" rx="3" fill="#b6a681"/><rect width="286" height="193" rx="3" fill="url(#navy)"/>
 <path d="M-10 135L126 0M53 203L286 0M188 203L286 105" stroke="#68758a" stroke-width=".8" opacity=".45"/>
 <use href="#mark" transform="translate(42 86) scale(.1)" fill="url(#foil)"/>
 <text x="143" y="157" text-anchor="middle" fill="#ccc1a6" font-family="Arial,sans-serif" font-size="8" letter-spacing="3">COTTON &amp; HOT FOIL</text>
</g>
<g transform="translate(679 338) rotate(14 72 117)" filter="url(#shadow)">
 <rect x="5" y="6" width="132" height="226" rx="3" fill="#1c3558"/><rect width="132" height="226" rx="3" fill="url(#paper)"/>
 <rect x="19" y="22" width="94" height="50" fill="#17243b"/><rect x="19" y="81" width="94" height="50" fill="#b9a476"/><rect x="19" y="140" width="94" height="50" fill="#cdc9bf"/><path d="M19 208H113" stroke="#b9b4a9"/>
</g>
<text x="500" y="740" text-anchor="middle" fill="#637082" font-family="Arial,sans-serif" font-size="11" letter-spacing="2">LACQUERA / A SAMPLE KIT PRESENTATION</text>
</svg>'''
(public/'brand/sample-kit-presentation.svg').write_text(s)
print('Built original Lacquera sample kit illustration.')
