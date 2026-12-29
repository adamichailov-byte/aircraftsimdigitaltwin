"""Synthetic cabin lighting, in CPACS deck coordinates."""
from math import dist

def add_lighting(model):
    nodes, edges = model['nodes'], model['edges']
    def part(key,kind,name,pos,size,**props):
        assert key not in nodes
        nodes[key]=dict(id=key,kind=kind,title=name,pos=pos,size=size,props=props,
                        system='lighting',source='Synthetic demonstration',tag=kind)
        return key

    def connect(a,b,points):
        def terminal(key):
            x,y,z=nodes[key]['pos']
            return [x,y,z+nodes[key]['size'][2]/2]
        route=[terminal(a),*points,terminal(b)]
        lo=list(map(min,zip(*route)))
        hi=list(map(max,zip(*route)))
        center=[(l+h)/2 for l,h in zip(lo,hi)]
        center[2]=lo[2]
        key=part('W-'+b,'Wiring','Cable to '+b,center,[h-l for l,h in zip(lo,hi)],
                 Route=f'{sum(dist(x,y) for x,y in zip(route,route[1:])):.2f} m')
        nodes[key]['route']=route
        for u,v in [(a,key),(key,b)]:
            edges.append(dict(a=u,b=v,kind='Feeds',reverse='Fed by',evidence='Synthetic'))

    part('BUS','Distribution','Cabin supply',[.56,0,1.89],[.48,.46,.22])
    part('PDU','Distribution','Distribution unit',[1.54,0,1.89],[.54,.54,.22])
    connect('BUS','PDU',[])
    for side,sign in [('L',-1),('R',1)]:
        for region,rows in [('F',range(1,8)),('A',range(8,14))]:
            label=('Forward' if region=='F' else 'Aft')+(' left' if side=='L' else ' right')
            x=2.07 if region=='F' else 7.9
            y=sign*1.02
            j=part('J-'+region+side,'Junctions',label+' box',[x,y,1.92],[.31,.34,.16])
            connect('PDU',j,[[1.66,sign*1.29,2],[x,sign*1.29,2]] if region=='A' else [[1.45,y,2]])
            for k,row in enumerate(rows):
                ref=f'mainDeck_row{row}{side}'
                sx=nodes[ref]['pos'][0]
                light=part(f'LT-{row:02}{side}','Lights',f'Light {row}{side}',[sx,sign*.55,1.84],[.52,.245,.09],Branch=label)
                edges.append(dict(a=light,b=ref,kind='Above row',reverse='Overhead light',evidence='Synthetic'))
                lane=y+sign*(k-3)*.043
                connect(j,light,[[x+.14,lane,2],[sx,lane,2],[sx,sign*.55,2]])

    parents={e['b']:e['a'] for e in edges if e['kind']=='Feeds'}
    assert len(parents)==sum(e['kind']=='Feeds' for e in edges)==62
    for key,n in nodes.items():
        if not n.get('system'):continue
        seen=set()
        while key!='BUS':
            assert key not in seen
            seen.add(key)
            key=parents[key]
        if n['kind']=='Lights':assert len(seen)==6

