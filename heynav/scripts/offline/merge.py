# Merges the Israel and Armenia OSM extracts into one sorted PBF (pyosmium).
import osmium, sys, os
out = 'il-am.osm.pbf'
if os.path.exists(out):
    os.remove(out)
w = osmium.SimpleWriter(out)
class Copy(osmium.SimpleHandler):
    def node(self, n): w.add_node(n)
    def way(self, x): w.add_way(x)
    def relation(self, r): w.add_relation(r)
# MergeInputReader yields objects from several files in id order, without duplicates.
reader = osmium.MergeInputReader()
for f in sys.argv[1:]:
    reader.add_file(f)
reader.apply(Copy())
w.close()
print('ok', os.path.getsize(out))
