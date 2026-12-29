"""Local synthetic hardware, with deck XYZ centres and links to planning operations."""
def add_hardware(model):
    nodes=model['nodes']
    plan=model['manufacturing']
    fixtures={}
    for key,n in nodes.items():
        if not n.get('system'):
            continue
        if not n.get('route'):
            x,y,z=n['pos']
            w,d,_=n['size']
            fixtures['BR-'+key]=dict(kind='Mounting cradle',owner=key,center=[x,y,z],size=[w+.09,d+.06,.05])
            continue
        # Choose a straight section clear of the junction and lamp bodies.
        if key=='W-PDU':
            center=[1.04,0,2]
            axis='X'
        elif key.startswith('W-J-'):
            side=1 if key.endswith('R') else -1
            center=[n['route'][1][0],side*.635,2]
            axis='Y'
        else:
            x,y,_=n['route'][-2]
            center=[x,.731 if y>0 else -.731,2]
            axis='Y'
        assert any(all(min(a,b)-1e-7<=v<=max(a,b)+1e-7 for a,b,v in zip(u,t,center))
                   for u,t in zip(n['route'],n['route'][1:]))
        for prefix,kind in [('CL','Harness saddle'),('CV','Hinged cover')]:
            fixtures[prefix+'-'+key]=dict(kind=kind,owner=key,center=center,axis=axis)
    for task in plan['tasks'].values():
        task['hardware']=[k for k,v in fixtures.items() if v['owner'] in task['parts']]
    plan['hardware']=fixtures
    assert len(fixtures)==94
