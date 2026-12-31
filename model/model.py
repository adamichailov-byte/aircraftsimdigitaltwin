"""Extract the cabin subset. Deck axes X aft, Y right, Z up. All distances in m."""
import json, hashlib, re
from pathlib import Path
from lighting import add_lighting
from manufacturing import add_manufacturing
from hardware import add_hardware
from systems import add_systems
from air import add_air
from psu import add_psus
from interior import add_interior
import xml.etree.ElementTree as ET
data_dir=Path(__file__).resolve().parents[1]/'data'
files=['fuselageDecks.xml','fuselageStructure.xml']
data=[(data_dir/'cpacs'/f).read_bytes() for f in files]
d,s=map(ET.fromstring,data)
for tag in ['section','segment','fuselageProfile']:
    a,b=[[''.join(ET.tostring(e,encoding='unicode').split()) for e in root.iter(tag)] for root in [d,s]]
    assert a and a==b
def uid(e): return e.attrib['uID']
def index(root):return {uid(e):e for e in root.iter() if 'uID' in e.attrib}
D,S=index(d),index(s)
def val(e,k,default=None):return float(e.findtext(k,default))
def xyz(e):return [val(e,'transformation/translation/'+k,'0') for k in 'xyz']
origin=xyz(D['mainDeck'])
nodes={}
edges=[]
def link(a,b,kind,reverse,derived=False):
    edges.append(dict(a=a,b=b,kind=kind,reverse=reverse,evidence='Spatial' if derived else 'CPACS'))
def add(e,kind,title,pos,size,**props):
    i=uid(e)
    assert i not in nodes
    nodes[i]=dict(id=i,kind=kind,title=title,pos=[round(v,5) for v in pos],size=[round(v,5) for v in size],source=files[int(i in S)],tag=e.tag,props=props)
    return i
definitions={}
for e in d.iter():
    ref=e.findtext('deckElementUID')
    if not ref:continue
    t=D[ref]
    box=t.find('.//cuboid')
    dims=[val(box,k) for k in ['lengthX','depthY','heightZ']]
    assert xyz(box)==[0,-dims[1]/2,0]
    rot=val(e,'transformation/rotation/z','0')
    assert rot in [0,180]
    x,y,z=xyz(e)
    title=e.findtext('name')
    if e.tag=='seatModule':title='Row '+uid(e).split('row')[1]
    i=add(e,{'seatModule':'Seats','galley':'Galleys','lavatory':'Lavatories'}[e.tag],title,[x+dims[0]/2*(1 if not rot else -1),y,z],dims,Mass=str(val(t,'mass/mass')).removesuffix('.0')+' kg',Yaw=f'{rot:g}°',**({'Seats':t.findtext('numberOfSeats')} if e.tag=='seatModule' else {}))
    nodes[i]['placementOrigin']=[x,y,z]
    definitions[ref]=dict(name=t.findtext('name'),source=files[0],tag=t.tag,size=dims)
    link(i,ref,'Instance of','Instances')
for e in d.iter('space'):
    x,y=[list(map(float,e.findtext(k).split(';'))) for k in 'xy']
    add(e,'Passages',e.findtext('name').replace('Passageway to the ','').capitalize()+' passage',[(min(x)+max(x))/2,(min(y)+max(y))/2,0],[max(x)-min(x),max(y)-min(y),val(e,'height')])
for e in d.iter('deckDoor'):
    c=D[e.findtext('opening/cutOutUID')]
    x=val(c,'positionX')-origin[0]
    side=val(c,'orientationVector/y')
    w,h=val(c,'deltaY'),val(c,'deltaZ')
    i=add(e,'Doors',e.findtext('name'),[x,side*1.4,val(c,'referenceZ')-origin[2]-h/2],[w,.065,h],Type=e.findtext('doorType'),Capacity=e.findtext('paxCapacity'))
    definitions[uid(c)]=dict(name=c.findtext('name'),source=files[0],tag='cutOut')
    link(i,uid(c),'Opens at','Door')
    for j,m in nodes.items():
        if m['kind']=='Passages' and abs(x-m['pos'][0])<.01 and side*m['pos'][1]>0:link(i,j,'Aligned passage','Aligned door',True)
for e in s.iter('frame'):
    x=val(e,'framePosition/positionX')-origin[0]
    if 0<x<15:
        add(e,'Frames','Frame '+uid(e)[-1],[x,0,-.32],[.04,2.9,2.35],Profile=e.findtext('framePosition/structuralElementUID'))
        link(uid(e),'ZFrame','Profile','Frames')
definitions['ZFrame']=dict(name='Z frame',source=files[1],tag=S['ZFrame'].tag)
for e in s.iter('paxCrossBeam'):
    f=e.findtext('frameUID')
    link(add(e,'Crossbeams','Crossbeam '+uid(e)[-1],[nodes[f]['pos'][0],0,val(e,'positionZ')-origin[2]],[.06,2.78,.1]),f,'Frame reference','Crossbeam')
for e in s.iter('longFloorBeam'):
    if 'pax' not in uid(e):continue
    xs=[]
    for p in e:
        b=p.findtext('crossBeamUID')
        link(uid(e),b,'Crossbeam reference','Rail')
        xs.append(nodes[b]['pos'][0])
    add(e,'Rails','Seat rail '+uid(e)[-2:],[(min(xs)+max(xs))/2,val(e[0],'positionY'),-.02],[max(xs)-min(xs),.035,.03])
for e in s.iter('floorPanel'):
    if 'pax' not in uid(e):continue
    a,b=[val(e,k)-origin[0] for k in ['startX','endX']]
    ys=[]
    for k in ['longFloorBeam1UID','longFloorBeam2UID']:
        j=e.findtext(k)
        link(uid(e),j,'Rail boundary','Panel')
        ys.append(nodes[j]['pos'][1])
    add(e,'Floor panels','Panel '+uid(e).split('Panel')[1],[(a+b)/2,sum(ys)/2,-.02],[b-a,abs(ys[1]-ys[0]),.02])
seats=[m for m in nodes.values() if m['kind']=='Seats']
for m in seats:
    x,y,_=m['pos']
    for n in nodes.values():
        X,Y,_=n['pos']
        if n['kind']=='Seats' and X==x and Y>y:link(m['id'],n['id'],'Across aisle','Across aisle',True)
        if n['kind']=='Seats' and Y==y and 0<X-x<1.3:link(m['id'],n['id'],'Next row','Previous row',True)
        if n['kind']=='Rails' and abs(X-x)<n['size'][0]/2 and abs(Y-y)<.51:link(m['id'],n['id'],'Rail below','Seat above',True)
        if n['kind']=='Passages' and y*Y>0 and abs(x-X)<.66:link(m['id'],n['id'],'Adjacent passage','Adjacent seats',True)
assert len(nodes)==59 and len(seats)==26
assert all(e[k] in nodes or e[k] in definitions for e in edges for k in ['a','b'])
assert all(any(i in [e['a'],e['b']] for e in edges) for i in nodes)
model=dict(schemaVersion=5,cpacs='3.5',origin=origin,coordinates='Deck metres, X aft Y right Z up. pos = footprint center at base. Structural profiles and wall Y schematic.',sha256={f:hashlib.sha256(b).hexdigest() for f,b in zip(files,data)},nodes=nodes,definitions=definitions,edges=edges)

assert sum(e['kind']=='Aligned passage' for e in edges)==4
assert len(edges)==134
add_lighting(model)
add_manufacturing(model)
add_hardware(model)
add_systems(model)
add_interior(model)
add_air(model)
add_psus(model)
(data_dir/'aircraft.json').write_text(json.dumps(model,indent=2),encoding='utf-8')
print(len(nodes),len(edges))


