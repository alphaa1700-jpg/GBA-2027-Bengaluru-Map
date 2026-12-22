# Bengaluru Ward Explorer — Raithana Kanasu

**Company / personal project:** Raithana Kanasu  \n\nA lightweight React + Vite + TypeScript + Leaflet website for browsing Greater Bengaluru Authority's 369 wards. Ward directory, ward names, corporation grouping, reservation, and Gazette source metadata are bundled locally in `src/data/wards.json`; the app does not query a ward database/API at runtime.

## Run locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

Deploy the project root to Vercel (Vite preset / build command `npm run build`, output directory `dist`).

## Ward boundaries (bundled locally)

The five March 7, 2026 GBA reservation Gazette PDFs contain ward numbers, names and reservation information, but they do **not** include digital polygon boundary geometry or ward-wise house counts. The project bundles the downloaded 369-feature GeoJSON locally and links its properties to the ward profiles.

1. Download the 369-ward GeoJSON from the Bengaluru GBA ward layer here: https://bharatlas.com/view/wards_bengaluru_gba (Download → GeoJSON). The page identifies OpenCity as the source and provides a CC0 license for its dataset snapshot.
2. Save it as `public/data/gba-wards.geojson`.
3. Restart the dev server or rebuild/deploy. The map reads the GeoJSON from the local `public/data` folder and clickable features will be loaded without a ward-data API.

If the downloaded GeoJSON uses different property names for corporation, ward number, and ward name, update the property mapping in `src/App.tsx` (`onEachFeature` and `styleFeature`). The code currently checks common variants including `ward_no`, `wardNumber`, `ward`, `WARD_NO`, `ward_name`, `wardName`, `name`, `corporation`, `city_corporation`, and `corp`.

## Data notes

- The static directory and bundled GeoJSON each include 369 entries: Central 63, East 50, North 72, South 72, West 112.
- Reservation/name data is extracted from the uploaded Karnataka Gazette notifications dated 07 March 2026: UDD 16 BBS 2026 (Central), UDD 17 BBS 2026 (East), UDD 18 BBS 2026 (West), UDD 19 BBS 2026 (North), UDD 20 BBS 2026 (South), Annexure-4.
- Household and house counts remain unavailable because the GeoJSON does not provide them. Population, sex breakdown, SC/ST population, Assembly constituency, RO division, ARO subdivision, and zone are read directly from GeoJSON properties. Ward area is approximated from polygon geometry. The reservation Gazette refers to the 2011 Census basis for delimitation but does not publish those ward-level population or house counts in this notice. UI displays unavailable rather than estimated numbers.
- Some split/wrapped reservation rows in the PDF extraction need a human visual check against Annexure-4; values marked `Not parsed — verify Gazette` are surfaced honestly and should be reviewed before public use.
- The base map uses OpenStreetMap tiles (internet required for the background map); ward data and GeoJSON are local static assets.

## Data file

Edit `src/data/wards.json` to enrich ward records. Each object includes:

```ts
{
  id, corporation, corporationName, wardNumber, wardName,
  reservation, womenReserved, assemblyConstituency,
  population2011, households, houses, areaSqKm, localities, dataSource
}
```

## Sources

- Karnataka Gazette, 07 March 2026, UDD 16–20 BBS 2026, ward-wise reservation Annexure-4 (uploaded source PDFs).
- Bengaluru GBA 369 ward boundary dataset: https://bharatlas.com/view/wards_bengaluru_gba
- OpenCity GBA Wards Delimitation dataset: https://data.opencity.in/dataset/gba-wards-delimitation-2025
- OpenStreetMap basemap tiles: https://www.openstreetmap.org/copyright
