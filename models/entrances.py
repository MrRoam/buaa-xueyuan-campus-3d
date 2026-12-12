"""Extract entrance nodes of the campus building ways from the archived OSM."""
import json
from pathlib import Path
import xml.etree.ElementTree as ET

folder = Path(__file__).resolve().parents[1] / 'data'
osm = ET.parse(folder / 'source.osm')
ways = {f['id'] for f in json.loads((folder / 'campus.geojson').read_text(encoding='utf8'))['features']
        if f['properties'].get('building')}
nodes = {n.get('id'): [float(n.get('lon')), float(n.get('lat'))]
         for n in osm.findall('node') if n.find("tag[@k='entrance']") is not None}
points = {}
for w in osm.findall('way'):
    key = 'way/' + w.get('id')
    if key not in ways:
        continue
    ids = dict.fromkeys(nd.get('ref') for nd in w.findall('nd'))
    entries = [nodes[i] for i in ids if i in nodes]
    if entries:
        points[key] = entries
(folder / 'entrances.json').write_text(json.dumps(points, indent=2)+'\n', encoding='utf8')
