"""Conceptual passenger services. Host coordinates come from the deck occurrence."""
def add_systems(model):
    nodes=model['nodes']
    devices={}
    links=[]
    def unit(id,title,kind,center,size,role,host=None):
        assert id not in devices
        devices[id]=dict(id=id,title=title,kind=kind,center=center,size=size,
                         role=role,host=host,source='Illustrative RA-52 design')
        return id
    def link(a,b,medium,interface):
        links.append(dict(source=a,target=b,medium=medium,interface=interface))
    def feed(a,b):link(a,b,'power','Power harness')
    def data(a,b):link(a,b,'data','Wired network')
    for id,n in nodes.items():
        if not n.get('system') or n.get('route'):continue
        x,y,z=n['pos']
        kind='Lighting' if n['kind'] in ['Lights','Junctions'] else 'Distribution'
        role={'BUS':'Supply boundary for the cabin electrical model.',
              'PDU':'Splits cabin power between lighting, passenger services and network equipment.'}.get(id,
              'Distributes power to the local lights.' if n['kind']=='Junctions' else 'Illuminates this double-seat module.')
        unit(id,n['title'],kind,[x,y,z+n['size'][2]/2],n['size'],role)
        devices[id]['existing']=True
    parents={e['b']:e['a'] for e in model['edges'] if e['kind']=='Feeds'}
    for id in devices:
        if id=='BUS':continue
        wire=parents[id]
        feed(parents[wire],id)
        links[-1].update(cable=wire,route=nodes[wire]['route'])
    unit('MEDIA','Media server','Entertainment',[1.25,-1.02,1.46],[.48,.42,.28],
         'Stores the local film and audio catalogue. Provides content to the switch independently of Wi-Fi.')
    unit('SW','Cabin switch','Network',[1.25,-1.02,1.76],[.48,.42,.18],
         'Distributes wired media traffic to seat zones and links the two wireless access points.')
    data('MEDIA','SW')
    for i in ['MEDIA','SW']:feed('PDU',i)
    for label,x in [('Forward',4.3),('Aft',10.8)]:
        ap=unit('AP-'+label[0],label+' Wi-Fi','Wi-Fi',[x,0,2.03],[.42,.38,.09],
                'Provides wireless access to the local cabin network. Its wired uplink and power feed are independent. Internet backhaul is outside this model.')
        data('SW',ap)
        feed('PDU',ap)
        for s,y in [('L',-1.19),('R',1.19)]:
            zone=unit('ZONE-'+label[0]+s,label+' '+('left' if s=='L' else 'right')+' hub','Zone hubs',
                      [x,y,.21],[.39,.24,.25],'Distributes power and network service to the seat electronics in this zone.')
            feed('PDU',zone)
            data('SW',zone)
    for id,n in nodes.items():
        if n['kind']!='Seats':continue
        label=id.split('row')[1]
        row=int(label[:-1])
        side=label[-1]
        zone='ZONE-'+('F' if row<=7 else 'A')+side
        x,y,_=n['pos']
        box=unit('SEB-'+label,'Seat box '+label,'Seat electronics',[x,y,.246],[.31,.36,.126],
                 'One under-seat unit per pair. Passes media to the displays and supplies power to both screens and charging ports.',id)
        data(zone,box)
        feed(zone,box)
        for offset,col in zip([-.25,.25],'AB' if side=='L' else 'CD'):
            seat=str(row)+col
            screen=unit('IFE-'+seat,'Screen '+seat,'Entertainment',[x+.35,y+offset,.871],[.035,.322,.191],
                        'Seatback display. Both a power feed and a wired content path are required. The seat code identifies the host backrest.',id)
            usb=unit('USB-'+seat,'USB-C '+seat,'Passenger power',[x+.336,y+offset,.741],[.031,.119,.04],
                     'Local charging outlet below the screen. Power only, with no data connection in this example.',id)
            feed(box,screen)
            feed(box,usb)
            data(box,screen)
    for medium,root in [('power','BUS'),('data','MEDIA')]:
        edges=[e for e in links if e['medium']==medium]
        parent={e['target']:e['source'] for e in edges}
        assert len(parent)==len(edges)
        for key in devices:
            if medium=='data' and devices[key]['kind'] in ('Distribution','Lighting','Passenger power'):continue
            seen=set()
            while key!=root:
                assert key not in seen
                seen.add(key)
                key=parent[key]
    model['systems']=dict(devices=devices,links=links,
        datum='Deck XYZ metres, nominal device centres. Synthetic passenger equipment. Routes are schematic.',
        seating='Host backrest numbers, not passenger viewing assignments.')
