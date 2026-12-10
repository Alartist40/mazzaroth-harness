# maps/ — Optional PMTiles Placeholder

Intentionally empty. This data set does not ship multi-GB map archives.

If you need offline maps, prefer small **GeoJSON** extracts (Natural Earth is
public domain) under a future `04_json/maps/` folder. For detailed vector tiles,
a regional Protomaps extract can live here:

```bash
pmtiles extract https://build.protomaps.com/<YYYYMMDD>.pmtiles \
  region.pmtiles --bbox=minlon,minlat,maxlon,maxlat --maxzoom=10
```

Query PMTiles with byte-range reads. Record it in `../../MANIFEST.csv`.
