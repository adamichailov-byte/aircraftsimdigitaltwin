"""Illustrative installation planning rules for the fictional lighting network."""
from graphlib import TopologicalSorter

def add_manufacturing(model):
    nodes=model['nodes']
    feed=[(e['a'],e['b']) for e in model['edges'] if e['kind']=='Feeds']
    upstream={b:a for a,b in feed}
    tasks, precedence, plans = {}, [], {}
    def task(key, title, instruction, result, *parts):
        assert key not in tasks and all(i in nodes for i in parts)
        tasks[key]=dict(id=key,title=title,instruction=instruction,result=result,parts=parts)
        for i in parts:
            plans.setdefault(i,[]).append(key)
        return key
    def needs(after,before,basis,why):
        precedence.append(dict(before=before,after=after,basis=basis,why=why))

    for i,n in nodes.items():
        if not n.get('system') or n.get('route'):continue
        place=n['props'].get('Branch','')
        position=f"above row {i.split('-')[1].lstrip('0')} in the {place.lower()} branch" if n['kind']=='Lights' else f"at the marked {n['title'].lower()} position"
        prep=task('site:'+i,'Check mounting location',
                  f'Compare the location of {i} {position} with the layout. Identify the intended support and connector approach.',
                  'The location and connector side agree with the layout.',i)
        mount=task('mount:'+i,'Mount '+n['title'][0].lower()+n['title'][1:],
                   f'Locate {i} on the modelled support {position}. Orient the housing so the cable entry faces the planned route and retain the housing.',
                   'The housing is supported independently of its cable and the interface remains accessible.',i)
        needs(mount,prep,'Fit',f'An incorrect position for {i} would shift the connector away from the planned cable endpoint.')

    for wire,n in nodes.items():
        if not n.get('route'):continue
        src=upstream[wire]
        dst,=[b for a,b in feed if a==wire]
        access=task('access:'+wire,'Check route access',
                    f'Identify the open overhead route for {wire} between the planned locations of {src} and {dst}. Check the modelled support points.',
                    'The route and both endpoint locations are accessible.',wire)
        route=task('route:'+wire,'Route harness',
                   f'Lay out {wire} along the highlighted run from {src} to {dst}. Leave the ends free at the interface locations.',
                   'The run follows the modelled path with both ends identifiable.',wire)
        retain=task('retain:'+wire,'Secure harness',
                    f'Capture {wire} at the modelled supports along the route. Keep the free ends accessible at {src} and {dst}.',
                    'The supports carry the cable without relying on either connector.',wire)
        join=task('join:'+wire,'Connect '+dst,
                  f'Match the two ends of {wire} to the interfaces on {src} and {dst}. Seat the connections with the cable supported.',
                  f'Both ends match the {src} → {dst} branch and remain visible for inspection.',wire,src,dst)
        inspect=task('inspect:'+wire,'Inspect exposed run',
                     f'Trace {wire} visually from {src} to {dst}. Compare the routing, retention and endpoint identities with the highlighted network.',
                     'A review record covers the exposed route and both terminations.',wire,src,dst)
        close=task('close:'+wire,'Close local access',
                   f'Restore the hinged access cover for {wire} only after the exposed-run review. Check the cover does not interfere with the cable.',
                   'The local cover is in place with no cable crossing its edge.',wire)
        needs(route,access,'Access',f'The assumed overhead passage must be open to place {wire} along its route.')
        needs(retain,route,'Geometry','The cable must occupy its planned path before the supports can capture it.')
        needs(join,retain,'Strain relief',f'Retention keeps cable weight off the connectors.')
        for endpoint in (src,dst):
            needs(join,'mount:'+endpoint,'Interface',f'Mounting {endpoint} prevents its connector from shifting during mating.')
        needs(inspect,join,'Verification','Both connections must exist before a reviewer can verify the endpoint pairing and retention.')
        needs(close,inspect,'Access','The cover conceals the saddle and cable. Closing it first blocks the retention check.')
        if nodes[dst]['kind']=='Lights':
            plans[dst]=[access,route,retain,*plans[dst],close]
    graph=TopologicalSorter()
    for e in precedence:
        assert e['before'] in tasks and e['after'] in tasks and e['why']
        graph.add(e['after'],e['before'])
    assert set(graph.static_order())==set(tasks)
    assert set(plans)=={i for i,n in nodes.items() if n.get('system')}
    model['manufacturing']=dict(source='Synthetic demonstration only',tasks=tasks,precedence=precedence,plans=plans)
