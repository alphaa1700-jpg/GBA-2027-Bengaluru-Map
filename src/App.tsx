import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import type { Layer, PathOptions } from 'leaflet';
import { Search, MapPin, Layers, Building2, Users, House, Ruler, Info, X, ChevronRight, Download, FileText, ExternalLink } from 'lucide-react';
import wardsData from './data/wards.json';
import type { Ward } from './types';

const wards = wardsData as Ward[];
const corpOptions = ['All corporations', 'Central', 'East', 'North', 'South', 'West'];

const palette: Record<string, string> = { Central:'#0e9f8a', East:'#2d78cc', North:'#9b59b6', South:'#d97736', West:'#597a4a' };

type GeoFeature = { type: string; properties?: Record<string, any>; geometry?: any };
const readProp = (p: Record<string, any>, keys: string[]) => {
  for (const key of keys) if (p[key] !== undefined && p[key] !== null && p[key] !== '') return p[key];
  return undefined;
};
const corporationFromGeo = (p: Record<string, any>) => String(readProp(p, ['Corporation','corporation','city_corporation','corp','CORPORATION']) ?? '');
const numberFromGeo = (p: Record<string, any>) => Number(readProp(p, ['ward_no','wardNumber','ward','WARD_NO','Ward_No','ward_id']));
const nameFromGeo = (p: Record<string, any>) => String(readProp(p, ['ward_name','wardName','name','WARD_NAME','Ward_Name']) ?? '');
const matchGeoWard = (feature: GeoFeature) => {
  const p = feature.properties ?? {};
  const num = numberFromGeo(p);
  const corp = corporationFromGeo(p).toLowerCase();
  const name = nameFromGeo(p).toLowerCase();
  return wards.find(w => w.wardNumber === num && (corp.includes(w.corporation.toLowerCase()) || corp === w.corporation.toLowerCase()))
    ?? wards.find(w => w.wardNumber === num && w.wardName.toLowerCase() === name)
    ?? wards.find(w => w.wardName.toLowerCase() === name);
};
const numeric = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};
const formatNumber = (value: unknown) => {
  const n = numeric(value);
  return n === null ? 'Not available' : Math.round(n).toLocaleString('en-IN');
};
// Approximate polygon area using spherical coordinates; GeoJSON coordinates are [longitude, latitude].
const ringAreaKm2 = (ring: number[][]) => {
  if (!ring || ring.length < 3) return 0;
  const radius = 6371.0088;
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const [lon1, lat1] = ring[i];
    const [lon2, lat2] = ring[(i + 1) % ring.length];
    sum += (lon2 - lon1) * Math.PI / 180 * (2 + Math.sin(lat1 * Math.PI / 180) + Math.sin(lat2 * Math.PI / 180));
  }
  return Math.abs(sum * radius * radius / 2);
};
const featureAreaKm2 = (geometry: any) => {
  if (!geometry) return null;
  let area = 0;
  if (geometry.type === 'Polygon') {
    const rings = geometry.coordinates ?? [];
    area = ringAreaKm2(rings[0] ?? []) - rings.slice(1).reduce((s: number, r: number[][]) => s + ringAreaKm2(r), 0);
  } else if (geometry.type === 'MultiPolygon') {
    area = (geometry.coordinates ?? []).reduce((s: number, polygon: number[][][]) =>
      s + ringAreaKm2(polygon[0] ?? []) - polygon.slice(1).reduce((h: number, r: number[][]) => h + ringAreaKm2(r), 0), 0);
  }
  return Number.isFinite(area) && area > 0 ? area : null;
};

function MapFocus({ selected }: { selected: Ward | null }) {
  const map = useMap();
  useEffect(() => { if (selected) map.setView([12.9716,77.5946], Math.max(map.getZoom(), 12), { animate:true }); }, [selected, map]);
  return null;
}

function App() {
  const [query, setQuery] = useState('');
  const [corp, setCorp] = useState('All corporations');
  const [selected, setSelected] = useState<Ward | null>(null);
  const [geo, setGeo] = useState<any>(null);
  const [geoError, setGeoError] = useState(false);
  const geoRef = useRef<any>(null);

  useEffect(() => {
    fetch('/data/gba-wards.geojson')
      .then(r => { if (!r.ok) throw new Error('GeoJSON missing'); return r.json(); })
      .then(setGeo).catch(() => setGeoError(true));
  }, []);

  const filtered = useMemo(() => wards.filter(w => (corp === 'All corporations' || w.corporation === corp) &&
    `${w.wardNumber} ${w.wardName} ${w.corporation} ${w.reservation}`.toLowerCase().includes(query.toLowerCase())), [corp, query]);

  const onEachFeature = (feature: GeoFeature, layer: Layer) => {
    const ward = matchGeoWard(feature);
    if (ward) {
      layer.bindTooltip(`${ward.wardNumber} · ${ward.wardName}`, { sticky:true });
      layer.on('click', () => setSelected(ward));
    } else {
      const p = feature.properties ?? {};
      layer.bindTooltip(`${numberFromGeo(p)} · ${nameFromGeo(p)}`, { sticky:true });
    }
  };
  const styleFeature = (feature: GeoFeature | undefined): PathOptions => {
    if (!feature) return { color:'#ffffff', weight:1, opacity:1, fillColor:'#7b9a92', fillOpacity:.35 };
    const ward = matchGeoWard(feature);
    const fill = ward ? palette[ward.corporation] : '#7b9a92';
    const isSelected = selected && ward?.id === selected.id;
    return { color:isSelected?'#102b28':'#ffffff', weight:isSelected?3:1.2, opacity:1, fillColor:fill, fillOpacity:isSelected ? .85 : .44 };
  };

  const selectedFeature = selected && geo?.features?.find((f: GeoFeature) => matchGeoWard(f)?.id === selected.id);
  const geoProps: Record<string, any> = selectedFeature?.properties ?? {};
  const profilePopulation = numeric(readProp(geoProps, ['TOT_P','population','Population'])) ?? selected?.population2011;
  const malePopulation = numeric(readProp(geoProps, ['TOT_M']));
  const femalePopulation = numeric(readProp(geoProps, ['TOT_F']));
  const scPopulation = numeric(readProp(geoProps, ['SC_P']));
  const stPopulation = numeric(readProp(geoProps, ['ST_P']));
  const profileAssembly = String(readProp(geoProps, ['Assembly','ac','assemblyConstituency']) ?? selected?.assemblyConstituency ?? '');
  const profileZone = String(readProp(geoProps, ['zone_name','zone']) ?? '');
  const profileRO = String(readProp(geoProps, ['RO_Division','RO_Name']) ?? '');
  const profileARO = String(readProp(geoProps, ['ARO_ Sub Division','ARO_Sub_Division','ARO_Name']) ?? '');
  const profileArea = selectedFeature ? featureAreaKm2(selectedFeature.geometry) : selected?.areaSqKm;
  const selectWard = (ward: Ward) => { setSelected(ward); setCorp(ward.corporation); };
  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(wards, null, 2)], { type:'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'gba-wards-2026.json'; a.click(); URL.revokeObjectURL(url);
  };

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Layers size={20}/></div><div><strong>Bengaluru Ward Explorer</strong><span>Raithana Kanasu · Greater Bengaluru Authority</span></div></div>
      <div className="header-meta"><span className="live-dot"/>Local data · No runtime database <button className="download-btn" onClick={downloadJson}><Download size={15}/> Export data</button></div>
    </header>
    <main className="layout">
      <aside className="sidebar">
        <div className="intro"><div className="eyebrow">CITY WARD DIRECTORY</div><h1>Explore Bengaluru,<br/><em>ward by ward.</em></h1><p>Search and inspect the 369 GBA wards across five city corporations.</p></div>
        <div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search ward, area or number"/><kbd>⌘ K</kbd></div>
        <div className="corp-filter"><label>Corporation</label><select value={corp} onChange={e=>{setCorp(e.target.value);setSelected(null)}}>{corpOptions.map(c=><option key={c}>{c}</option>)}</select></div>
        <div className="result-head"><span>{filtered.length} wards</span><span>Final list · 07 Mar 2026</span></div>
        <div className="ward-list">{filtered.map(w=><button key={w.id} className={`ward-row ${selected?.id===w.id?'active':''}`} onClick={()=>selectWard(w)}>
          <span className="ward-num" style={{background:palette[w.corporation]}}>{w.wardNumber}</span><span className="ward-info"><strong>{w.wardName}</strong><small>{w.corporation} corporation</small></span><ChevronRight size={16}/>
        </button>)}</div>
        <div className="sidebar-foot"><Info size={14}/> Data is static and bundled with the app. Boundary GeoJSON is a separate local file.</div>
      </aside>
      <section className="map-area">
        <div className="map-title"><div><span className="eyebrow">INTERACTIVE CITY MAP</span><h2>Bengaluru <span>·</span> 5 corporations</h2></div><div className="legend">{['Central','East','North','South','West'].map(c=><span key={c}><i style={{background:palette[c]}}/>{c}</span>)}</div></div>
        <div className="map-wrap">
          <MapContainer center={[12.9716,77.5946]} zoom={11} minZoom={9} maxZoom={18} scrollWheelZoom className="leaflet-map">
            <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {geo && <GeoJSON ref={geoRef} data={geo} style={styleFeature} onEachFeature={onEachFeature} key={selected?.id ?? corp}/>}<MapFocus selected={selected}/>
          </MapContainer>
          {!geo && <div className="map-notice"><div className="notice-icon"><MapPin size={22}/></div><strong>{geoError ? 'Ward boundary file not found' : 'Loading ward boundary layer'}</strong><p>{geoError ? 'Add the official 369-ward GeoJSON as public/data/gba-wards.geojson to enable clickable ward shapes. The city basemap and ward directory are available now.' : 'The map is opening. Ward polygons load from a local GeoJSON file.'}</p>{geoError && <a href="https://bharatlas.com/view/wards_bengaluru_gba" target="_blank" rel="noreferrer">Get 369-ward GeoJSON <ExternalLink size={13}/></a>}</div>}
        </div>
        <div className="map-caption"><span><MapPin size={14}/> Bengaluru, Karnataka</span><span><FileText size={14}/> GBA Gazette notifications · 07 March 2026</span></div>
      </section>
      {selected && <aside className="detail-panel"><button className="close-detail" onClick={()=>setSelected(null)}><X size={17}/></button><div className="detail-kicker">WARD PROFILE</div><div className="detail-title"><span className="detail-number" style={{background:palette[selected.corporation]}}>{selected.wardNumber}</span><div><h2>{selected.wardName}</h2><p>{selected.corporationName}</p></div></div><div className="detail-tag">{selected.reservation}{selected.womenReserved?' · Women':''}</div><div className="metrics"><div><Users size={17}/><small>Population</small><strong>{formatNumber(profilePopulation)}</strong></div><div><House size={17}/><small>Households / houses</small><strong>{selected.households ?? selected.houses ?? 'Not available'}</strong></div><div><Ruler size={17}/><small>Ward area</small><strong>{profileArea ? `${profileArea.toFixed(2)} km² (GIS estimate)` : 'Not available'}</strong></div><div><Building2 size={17}/><small>Assembly constituency</small><strong>{profileAssembly || 'Not available'}</strong></div></div><div className="detail-section"><h3>Population breakdown · Census 2011</h3><p>Male: {formatNumber(malePopulation)} · Female: {formatNumber(femalePopulation)}<br/>SC: {formatNumber(scPopulation)} · ST: {formatNumber(stPopulation)}</p></div><div className="detail-section"><h3>Administrative area</h3><p>{[profileZone, profileRO, profileARO].filter(Boolean).join(' · ') || 'Administrative mapping not available'}</p></div><div className="detail-section"><h3>Area details</h3><p>{selected.localities.length ? selected.localities.join(', ') : 'Locality / boundary description can be added from the ward delimitation annexure or GIS dataset.'}</p></div><div className="source-card"><FileText size={16}/><div><strong>Official Gazette source</strong><small>{selected.dataSource}</small></div></div><div className="data-warning"><Info size={15}/><p>Population and constituency details are read from the bundled ward GeoJSON (Census 2011 demographic fields). Area is calculated from the ward polygon and is approximate. Household and house counts are not present in the source dataset, so they are not estimated.</p></div></aside>}
    </main>
    <footer><span>Raithana Kanasu · Personal project</span><span>Built with React · Vite · Leaflet</span><span>Source: Karnataka Gazette · UDD 16–20 BBS 2026 · OpenCity / bharatlas boundary reference</span></footer>
  </div>;
}

export default App;
