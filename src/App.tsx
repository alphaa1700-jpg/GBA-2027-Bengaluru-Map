import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import type { Layer, PathOptions } from 'leaflet';
import { Search, MapPin, Layers, Building2, Users, House, Ruler, Info, X, ChevronRight, Download, FileText, ExternalLink } from 'lucide-react';
import wardsData from './data/wards.json';
import type { Ward } from './types';

const wards = wardsData as Ward[];
const corpOptions = ['All corporations', 'Central', 'East', 'North', 'South', 'West'];
const palette: Record<string, string> = { Central:'#0e9f8a', East:'#2d78cc', North:'#9b59b6', South:'#d97736', West:'#597a4a' };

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

  const onEachFeature = (feature: any, layer: Layer) => {
    const p = feature.properties ?? {};
    const num = Number(p.ward_no ?? p.wardNumber ?? p.ward ?? p.WARD_NO ?? p.Ward_No ?? p.ward_id);
    const name = String(p.ward_name ?? p.wardName ?? p.name ?? p.WARD_NAME ?? p.Ward_Name ?? '');
    const c = String(p.corporation ?? p.city_corporation ?? p.corp ?? p.CORPORATION ?? '');
    const ward = wards.find(w => w.wardNumber === num && (c.toLowerCase().includes(w.corporation.toLowerCase()) || c === '' || c === w.corporation))
      ?? wards.find(w => w.wardNumber === num && w.wardName.toLowerCase() === name.toLowerCase());
    if (ward) {
      layer.bindTooltip(`${ward.wardNumber} · ${ward.wardName}`, { sticky:true });
      layer.on('click', () => setSelected(ward));
    }
  };
  const styleFeature = (feature: any): PathOptions => {
    const p = feature?.properties ?? {};
    const num = Number(p.ward_no ?? p.wardNumber ?? p.ward ?? p.WARD_NO ?? p.Ward_No ?? p.ward_id);
    const name = String(p.ward_name ?? p.wardName ?? p.name ?? p.WARD_NAME ?? p.Ward_Name ?? '').toLowerCase();
    const c = String(p.corporation ?? p.city_corporation ?? p.corp ?? p.CORPORATION ?? '').toLowerCase();
    const w = wards.find(x => x.wardNumber === num && (c.includes(x.corporation.toLowerCase()) || !c)) ?? wards.find(x => x.wardName.toLowerCase() === name);
    const fill = w ? palette[w.corporation] : '#7b9a92';
    const isSelected = selected && w?.id === selected.id;
    return { color:isSelected?'#102b28':'#ffffff', weight:isSelected?3:1.2, opacity:1, fillColor:fill, fillOpacity:isSelected ? .85 : .44 };
  };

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
      {selected && <aside className="detail-panel"><button className="close-detail" onClick={()=>setSelected(null)}><X size={17}/></button><div className="detail-kicker">WARD PROFILE</div><div className="detail-title"><span className="detail-number" style={{background:palette[selected.corporation]}}>{selected.wardNumber}</span><div><h2>{selected.wardName}</h2><p>{selected.corporationName}</p></div></div><div className="detail-tag">{selected.reservation}{selected.womenReserved?' · Women':''}</div><div className="metrics"><div><Users size={17}/><small>Population</small><strong>{selected.population2011?.toLocaleString('en-IN') ?? 'Not available'}</strong></div><div><House size={17}/><small>Households / houses</small><strong>{selected.households ?? selected.houses ?? 'Not available'}</strong></div><div><Ruler size={17}/><small>Ward area</small><strong>{selected.areaSqKm ? `${selected.areaSqKm} km²` : 'Not available'}</strong></div><div><Building2 size={17}/><small>Assembly constituency</small><strong>{selected.assemblyConstituency ?? 'Not included in this PDF'}</strong></div></div><div className="detail-section"><h3>Area details</h3><p>{selected.localities.length ? selected.localities.join(', ') : 'Locality / boundary description can be added from the ward delimitation annexure or GIS dataset.'}</p></div><div className="source-card"><FileText size={16}/><div><strong>Official Gazette source</strong><small>{selected.dataSource}</small></div></div><div className="data-warning"><Info size={15}/><p>Population figures in the Gazette are based on Census 2011 for delimitation; this reservation notification does not publish ward-wise house counts. Missing figures are left blank rather than estimated.</p></div></aside>}
    </main>
    <footer><span>Raithana Kanasu · Personal project</span><span>Built with React · Vite · Leaflet</span><span>Source: Karnataka Gazette · UDD 16–20 BBS 2026 · OpenCity / bharatlas boundary reference</span></footer>
  </div>;
}

export default App;
