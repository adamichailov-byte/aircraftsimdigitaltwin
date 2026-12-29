"""Synthetic seat-pair breakdown tied to the original CPACS occurrence IDs."""
def add_interior(model):
    types={
        'frame':('Support frame','Seat tracks, feet, braces and cross rails support the pair.',[0,-.16,0]),
        'trim':('Upholstery','Contoured cushions, headrests, bolsters and piping.',[-.19,.1,0]),
        'arms':('Armrests','Shared centre armrest and outboard armrests.',[0,.08,0]),
        'belt':('Lap belts','Webbing, buckle and tongue resting on the seat pans.',[-.19,.18,0]),
        'shell':('Back shells','Moulded shells provide the mounting faces for passenger equipment.',[.07,0,0]),
        'tray':('Tray tables','Stowed trays with hinges, retaining latches and literature pockets.',[.24,-.06,0]),
        'carrier':('Display carriers','Backplates with corner fasteners support the displays.',[.25,.12,0]),
        'loom':('Seat harness','Illustrative cable runs and connector collars link the under-seat box to the backrests.',[.04,0,0])
    }
    modules={}
    for host,n in model['nodes'].items():
        if n['kind']!='Seats':continue
        devices=[d for d in model['systems']['devices'].values() if d['host']==host]
        modules[host]={}
        for key,(name,description,offset) in types.items():
            associated=[d['id'] for d in devices if key=='loom' or (key=='carrier' and d['id'].startswith('IFE-')) or (key=='frame' and d['id'].startswith('SEB-')) or (key=='shell' and d['id'].startswith('USB-'))]
            modules[host][key]=dict(id=host+'.'+key,name=name,description=description,devices=associated,explode=offset)
    assert len(modules)==26
    model['interior']=dict(source='Original generic demonstration geometry',modules=modules,
                           offsetAxes='Exploded display offsets in viewer coordinates, metres')
