# Offline data (Israel + Armenia)

```bash
mkdir -p /home/user/offline && cd /home/user/offline
curl -sO https://download.openstreetmap.fr/extracts/asia/israel_and_palestine-latest.osm.pbf
curl -sO https://download.openstreetmap.fr/extracts/asia/armenia-latest.osm.pbf
pip install osmium
python3 /path/to/heynav/scripts/offline/merge.py israel_and_palestine-latest.osm.pbf armenia-latest.osm.pbf   # -> il-am.osm.pbf
python3 /path/to/heynav/scripts/offline/build_offline.py il-am.osm.pbf out                                    # -> out/graph.bin, out/search.json
```
`npm test` runs `test/offline.test.ts` against `/home/user/offline/out` when it exists (override with HN_GRAPH / HN_SEARCH).
Map tiles: `java -Xmx6g -jar planetiler.jar --osm-path=israel_and_palestine-latest.osm.pbf --output=israel.mbtiles --download --maxzoom=14` (Planetiler v0.9.3 from GitHub releases; ~3 minutes, ~127 MB). The Android app is built from these by `scripts/apk/build.cjs`.
Geofabrik resets connections from this environment; the OSM France mirror works.
