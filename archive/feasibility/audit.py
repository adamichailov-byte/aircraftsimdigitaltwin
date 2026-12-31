"""Rebuild the feasibility evidence from local snapshots using Python 3.12."""
from pathlib import Path
import csv, json, re, hashlib, xml.etree.ElementTree as ET
from collections import Counter
from html import escape
import os
os.chdir(Path(__file__).parent)
cpacs=Path('../../data/cpacs')
def xml(f):
    folder=cpacs if f in ['fuselageDecks','fuselageStructure'] else Path('.')
    return ET.parse(folder/(f+'.xml'))
d,s,p=map(xml,['fuselageDecks','fuselageStructure','systems_fuelCellPod'])
def index(r):
    ids=[e for e in r.iter() if e.get('uID')]
    result={e.get('uID'):e for e in ids}
    assert len(result)==len(ids)
    return result
idx=index(d)
for t in ['section','segment','fuselageProfile']:
    def content(r):return [''.join(ET.tostring(x,encoding='unicode').split()) for x in r.iter(t)]
    assert content(d)==content(s)
    print(t,len(content(d)))
for t in ['seatModule','frame','floorPanel','stringer','longFloorBeam']:
    print(t,len(list((d if t=='seatModule' else s).iter(t))))
edges=[]
def link(origin,a,b,c):edges.append([origin,a,b,c])
for door in d.iter('deckDoor'):
    cut=door.findtext('opening/cutOutUID')
    assert cut in idx
    link('fuselageDecks.xml',door.get('uID'),'opens_at',cut)
buttons=[]
for uid,e in idx.items():
    ref=e.findtext('deckElementUID')
    if not ref: continue
    shape=idx[ref].find('.//cuboid')
    x,y=[float(e.findtext('transformation/translation/'+k)) for k in 'xy']
    w,h,z=[float(shape.findtext(k)) for k in ['lengthX','depthY','heightZ']]
    rot=float(e.findtext('transformation/rotation/z','0'))
    assert rot in [0,180] and float(shape.findtext('.//translation/y'))==-h/2
    link('fuselageDecks.xml',uid,'instance_of',ref)
    label=uid.split('row')[-1] if e.tag=='seatModule' else e.tag[:3].title()
    info=f"{uid}  ·  {ref}  ·  origin ({x}, {y}) m  ·  {w} × {h} × {z} m  ·  yaw {rot:g}°"
    buttons.append(f'<button class="{e.tag}" data-info="{escape(info)}" style="left:{(x-(w if rot else 0)+.1)/15.4*100}%;top:{(y-h/2+1.5)/3*100}%;width:{w/15.4*100}%;height:{h/3*100}%">{label}</button>')
assert len(buttons)==30 and len(edges)==34
pi=index(p)
for c in p.iter('connection'):
    def endpoint(k):
        v=c.find(k)[0]
        if v.tag=='componentUID':assert v.text in pi
        return v.text
    link('systems_fuelCellPod.xml',endpoint('source'),c.findtext('connectionType'),endpoint('target'))
assert len(edges)==47
with open('relationships.csv','w',newline='') as f:
    writer=csv.writer(f);writer.writerow(['source_file','from','relationship','to']);writer.writerows(edges)
records=[]
for f in sorted(Path('.').glob('?.glb')):
    b=f.read_bytes()
    assert b[:4]==b'glTF' and len(b)==int.from_bytes(b[8:12],'little')
    g=json.loads(b[20:20+int.from_bytes(b[12:16],'little')])
    names=[n.get('name','') for n in g['nodes']]
    print(f,len(names),len(g['meshes']),sum(len(m['primitives']) for m in g['meshes']),[n for n in names if re.search('seat|galley|cabin|locker|middeck',n,re.I)])
    records.extend((f.name,n) for n in names)
for f in Path('.').glob('*.ac'):
    a=f.read_text();names=re.findall('^name "(.*)"',a,re.M)
    print(f,Counter(re.findall('^OBJECT (.*)',a,re.M)))
    records.extend((f.name,n) for n in names)
with open('object-names.csv','w',newline='') as f:
    w=csv.writer(f);w.writerow(['file','object']);w.writerows(records)
page="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>Cabin feasibility | Source check</title>
<style>body{margin:5% auto;padding:0 5%;max-width:1050px;background:#f5f7f7;color:#152e40;font:16px/1.55 system-ui}h1{font-size:clamp(27px,4vw,44px);line-height:1.12;margin:14px 0}small{color:#126962;font-weight:bold;letter-spacing:.12em}section{margin-top:28px;padding:22px;background:white;border:1px solid #dbe3e5;border-radius:12px}h2{margin:0 0 12px;font-size:21px}#deck{position:relative;aspect-ratio:15.4/3;background:#ecf2f5;border-block:2px solid #9daeb7;min-width:640px}button{position:absolute;border:0;background:#18685e;color:white;border-radius:4px;cursor:pointer;padding:0;font:bold 12px system-ui}.galley{background:#755492}.lavatory{background:#47638b}button:hover,button[aria-pressed=true]{background:#a84412}output{display:block;padding:15px 0;font-family:monospace}td,th{text-align:left;padding:6px 12px;border-bottom:1px solid #e2eaeb}table{font-size:14px;width:100%}a{color:#156781}.scroll{overflow:auto}summary{cursor:pointer;font-weight:bold}</style>
<small>FEASIBILITY STUDY &nbsp; / &nbsp; CPACS 3.5</small><h1>What the cabin files actually contain</h1>
<p>Short-range aircraft example · 13 rows · 52 seats · 2 galleys · 2 lavatories</p>
<section><h2>01 &nbsp; Engineering</h2><p>Select a block to inspect its source identifier, deck coordinates and envelope. Forward is left. Each green block represents two seats.</p>
<div class=scroll><div id=deck>""" + ''.join(buttons) + """</div></div><output id=info></output>
<p>These are plan views of lower footprints in deck coordinates. The gap between rows 7 and 8 is present in the source. Doors and fuselage outlines are omitted. Gal = galley, Lav = lavatory.</p>
<details><summary>Four verified door references</summary>DOORS</details></section>
<section><h2>02 &nbsp; Systems</h2>CPACS supplies a separate fuel-cell pod example. Its 13 connections demonstrate the data structure. None is assigned to this cabin.
<details open><summary>Inspect the separate network</summary>NETWORK</details></section>
<section><h2>03 &nbsp; Manufacturing</h2><small>FICTIONAL EXAMPLE ONLY</small><p id=work></p>
The selected object exists in the cabin XML. The activity and prerequisite are illustrative planning records. No source establishes the actual installation sequence or mounting hardware.</section>
<p>DLR-SL CPACS · <a href="https://github.com/DLR-SL/CPACS/tree/38b5ac6632f8751a3f30fa0eff6ab7c5c106a4a1/examples">Source examples</a> · <a href="../../data/cpacs/license.txt">Apache 2.0</a> · Adapted to a simplified plan and relationship tables.</p>
<script>const all=[...document.querySelectorAll('button')];function select(b){all.forEach(x=>x.setAttribute('aria-pressed',x===b));document.querySelector('#info').textContent=b.dataset.info;document.querySelector('#work').textContent='Confirm the designated '+b.className.replace('seatModule','seat module')+' location before recording the installation of '+b.dataset.info.split(' ')[0]+'.'}all.forEach(b=>b.onclick=()=>select(b));select(all.find(b=>b.textContent==='7L'))</script></html>"""
def table(rows):
    return '<div class=scroll><table><tr><th>From</th><th>Relationship</th><th>To</th></tr>'+''.join('<tr>'+''.join('<td>'+escape(x)+'</td>' for x in row[1:])+'</tr>' for row in rows)+'</table></div>'
Path('Cabin.html').write_text(page.replace('DOORS',table(edges[:4])).replace('NETWORK',table(edges[34:])),encoding='utf8')
Path('checksums.txt').write_text(''.join(hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.name+'\n' for f in sorted([*Path('.').iterdir(),*cpacs.iterdir()],key=lambda f:f.name) if f.suffix in ['.glb','.ac','.xml','.nas','.pdf','.xsd'] ))
