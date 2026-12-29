"""Illustrative RA-52 supply and return topology in CPACS deck coordinates."""
def add_air(model):
    units, ducts = {}, []

    def unit(key, title, kind, xyz, role, pair=None):
        assert key not in units
        units[key] = dict(id=key, title=title, kind=kind, center=xyz, role=role, pair=pair)
        return key

    def duct(a, b, radius, *bends, circuit='supply'):
        ducts.append(dict(source=a, target=b, radius=radius, circuit=circuit,
                          route=[units[a]['center'], *bends, units[b]['center']]))

    x0 = 7.88
    unit('PACK', 'Conditioned air inlet', 'Air handling', [6.87, 0, -.48],
         'Fresh conditioned air enters here. Pack internals are outside the cabin model.')
    unit('MIX', 'Mixing manifold', 'Air handling', [x0, 0, -.48],
         'Combines conditioned air and filtered recirculated air for both overhead supply ducts.')
    unit('COL', 'Return manifold', 'Air handling', [8.96, 0, -.48],
         'Collects both return ducts. Part of the flow recirculates and the rest leaves via the exhaust boundary.')
    unit('FILTER', 'Recirculation filter', 'Air handling', [8.61, 0, -.48],
         'Filters the recirculation stream before the fan.')
    unit('FAN', 'Recirculation fan', 'Air handling', [8.26, 0, -.48],
         'Moves filtered air back to the mixing manifold.')
    unit('OUT', 'Exhaust outlet', 'Air handling', [9.68, 0, -.48],
         'Air leaves the cabin model here. Pressure regulation is outside this demonstration.')
    duct('PACK', 'MIX', .105)
    for a,b in [('COL','FILTER'), ('FILTER','FAN'), ('FAN','MIX'), ('COL','OUT')]:
        duct(a,b,.086,circuit='return')

    for side, sign, cols in [('L',-1,'AB'), ('R',1,'CD')]:
        y = sign*1.29
        root = unit('SUP-'+side, 'Supply riser '+side, 'Supply ducts', [x0,y,1.81],
                    'Splits the sidewall riser into forward and aft overhead supply runs.')
        ret = unit('RET-'+side, 'Return duct '+side, 'Return ducts', [8.96,y,-.25],
                   'Joins the forward and aft underfloor returns on this side.')
        duct('MIX',root,.078,[x0,y,-.48])
        duct(ret,'COL',.074,[8.96,y,-.48],circuit='return')
        pairs = [n for n in model['nodes'].values() if n['kind']=='Seats' and n['id'].endswith(side)]
        # Build each trunk outwards from its own split. A shared segment exists only once.
        for supply,origin,parent in [(True,x0,root),(False,8.96,ret)]:
            for direction in (-1,1):
                last = parent
                for n in sorted(pairs,key=lambda n:abs(n['pos'][0]-.13-origin)):
                    x = n['pos'][0]-.13
                    if (x-origin)*direction <= 0:
                        continue
                    pair = n['id']
                    label = pair.split('row')[1]
                    if supply:
                        tap = unit('T-'+label,'Supply tee '+label,'Supply ducts',[x,y,1.81],
                                   'Takes air from the overhead trunk to the local distribution box.',pair)
                        duct(last,tap,.065)
                        box = unit('BOX-'+label,'Air box '+label,'Row distribution',[x,sign*.84,1.64],
                                   'Feeds two adjustable personal vents and a fixed cabin diffuser.',pair)
                        duct(tap,box,.045,[x,sign*.84,1.81])
                        slot = unit('DIF-'+label,'Diffuser '+label,'Diffusers',[x,sign*.59,1.54],
                                    'Fixed slot for general cabin air distribution along the aisle.',pair)
                        duct(box,slot,.033,[x,sign*.59,1.64])
                        for col,offset in zip(cols,[-.115,.115]):
                            seat = label[:-1]+col
                            v = unit('VENT-'+seat,'Air vent '+seat,'Seat vents',[x,sign*.84+offset,1.424],
                                     'Adjustable personal air outlet above seat '+seat+'. The adjacent slot supplies general cabin air.',pair)
                            duct(box,v,.024,[x,sign*.84+offset,1.59])
                    else:
                        tap = unit('R-'+label,'Return tee '+label,'Return ducts',[x,y,-.25],
                                   'Collects air from the low sidewall grille into the underfloor duct.',pair)
                        grille = unit('GR-'+label,'Return grille '+label,'Return grilles',[x,sign*1.354,.22],
                                      'Cabin air enters the return system near the floor. The cabin is a shared air volume.',pair)
                        duct(grille,tap,.04,[x,y,.22],circuit='return')
                        duct(tap,last,.061,circuit='return')
                    last = tap

    for circuit,root,leaves in [('supply','PACK',78),('return','MIX',26)]:
        reverse = circuit=='return'
        edges = [(d['target'],d['source']) if reverse else (d['source'],d['target'])
                 for d in ducts if d['circuit']==circuit and d['target']!='OUT']
        parents = {b:a for a,b in edges}
        assert len(parents)==len(edges) and len(set(parents)-set(parents.values()))==leaves
        for key in parents:
            seen = set()
            while key!=root:
                assert key not in seen
                seen.add(key)
                key = parents[key]
    assert len(ducts)==len(units)-1
    model['air'] = dict(units=units, ducts=ducts, basis='Illustrative RA-52 air distribution. No flow simulation.')
