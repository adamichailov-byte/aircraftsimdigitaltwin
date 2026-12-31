"""Passenger service assemblies anchored to the RA-52 seat pair occurrences."""
def add_psus(model):
    rows, parts, links = {}, {}, []
    equipment = model['systems']['devices']
    outlets = model['air']['units']

    def part(key, title, kind, role, row=None, seat=None):
        assert key not in parts and key not in equipment and key not in outlets
        parts[key] = dict(id=key, title=title, kind=kind, role=role, row=row, seat=seat)
        return key

    def connect(a, b, medium):
        links.append(dict(source=a, target=b, medium=medium))

    panel = part('ATT', 'Attendant panel', 'Crew communication',
                 'Shows the seat identity reported by the cabin call controller.')
    controller = part('CALL-CTRL', 'Call controller', 'Crew communication',
                      'Receives individual seat requests and forwards them to the attendant panel.')
    connect(controller, panel, 'call')
    for unit in (panel, controller):
        connect('PDU', unit, 'power')
    release = part('RELEASE', 'Release command', 'Mask compartment',
                   'Boundary for the compartment release signal. Trigger logic is outside this model.')
    for host, n in model['nodes'].items():
        if n['kind'] != 'Seats':
            continue
        label = host.split('row')[1]
        number, side = label[:-1], label[-1]
        row = 'PSU-'+label
        light = f'LT-{int(number):02}{side}'
        assert light in equipment
        lid = part('DOOR-'+label, 'Mask compartment '+label, 'Mask compartment',
                   'Shared hinged cover for the two masks. The release signal is separate from the oxygen supply.', row)
        source = part('O2-'+label, 'Oxygen source '+label, 'Emergency oxygen',
                      'Local oxygen supply for the two masks in this illustration. Independent of cabin ventilation.', row)
        connect(release, lid, 'release')
        seats = []
        for col in ('AB' if side=='L' else 'CD'):
            seat = number+col
            vent = 'VENT-'+seat
            assert outlets[vent]['pair']==host
            lamp = part('READ-'+seat, 'Reading light '+seat, 'Reading lights',
                        'Individual reading optic supplied through the existing row lighting unit.', row, seat)
            call = part('CALL-'+seat, 'Attendant call '+seat, 'Crew communication',
                        'Seat-addressed call switch. Its signal goes to the shared call controller.', row, seat)
            mask = part('MASK-'+seat, 'Oxygen mask '+seat, 'Emergency oxygen',
                        'Connected by a flexible hose to the local oxygen source and stored behind the shared cover.', row, seat)
            connect(light, lamp, 'power')
            connect(call, controller, 'call')
            connect(source, mask, 'oxygen')
            connect(lid, mask, 'houses')
            seats.append(dict(seat=seat, lamp=lamp, vent=vent, call=call, mask=mask))
        rows[row] = dict(id=row, title='Passenger service unit '+label, host=host, light=light,
                         box='BOX-'+label, lid=lid, source=source, seats=seats,
                         center=[n['pos'][0], outlets[seats[0]['vent']]['center'][1]+.115, 1.424])
    known = set(parts) | set(equipment) | set(outlets)
    assert len(rows)==26 and all(e[k] in known for e in links for k in ('source','target'))
    assert len({s['vent'] for r in rows.values() for s in r['seats']})==52
    model['psu'] = dict(rows=rows, parts=parts, links=links,
                        basis='Illustrative RA-52 passenger services. No certified layout or operational simulation.')
