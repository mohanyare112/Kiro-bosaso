import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = SUPABASE_URL && SUPABASE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

// Approximate Bosaso city centre. The map can be moved, zoomed, rotated and tilted.
const BOSASO = [49.1816, 11.2842];

function MapView({ listings, onSelect }) {
  const mapElement = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    if (!mapElement.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapElement.current,
      center: BOSASO,
      zoom: 12.2,
      pitch: 42,
      bearing: -10,
      maxPitch: 75,
      style: {
        version: 8,
        sources: {
          satellite: {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
            ],
            tileSize: 256,
            attribution: 'Tiles © Esri'
          },
          labels: {
            type: 'raster',
            tiles: [
              'https://basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}.png'
            ],
            tileSize: 256,
            attribution: '© OpenStreetMap © CARTO'
          }
        },
        layers: [
          { id: 'satellite', type: 'raster', source: 'satellite' },
          { id: 'labels', type: 'raster', source: 'labels', paint: { 'raster-opacity': 0.96 } }
        ]
      }
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
    mapRef.current = map;

    return () => {
      markersRef.current.forEach(marker => marker.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const drawMarkers = () => {
      markersRef.current.forEach(marker => marker.remove());
      markersRef.current = [];

      listings.forEach(home => {
        const lat = Number(home.latitude);
        const lng = Number(home.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const element = document.createElement('button');
        element.type = 'button';
        element.className = 'property-marker';
        element.textContent = home.monthly_rent
          ? '$' + Number(home.monthly_rent).toLocaleString()
          : 'Guri';
        element.setAttribute('aria-label', `Faahfaahinta ${home.title}`);
        element.addEventListener('click', () => onSelect(home));

        const marker = new maplibregl.Marker({ element, anchor: 'bottom' })
          .setLngLat([lng, lat])
          .addTo(map);
        markersRef.current.push(marker);
      });
    };

    if (map.isStyleLoaded()) drawMarkers();
    else map.once('load', drawMarkers);
  }, [listings, onSelect]);

  const resetMap = () => mapRef.current?.flyTo({
    center: BOSASO, zoom: 12.2, pitch: 42, bearing: -10, duration: 850
  });

  return (
    <div className="map-wrap">
      <div ref={mapElement} className="map-canvas" />
      <div className="map-label"><span className="live-dot" /> Bosaso, Soomaaliya</div>
      <button className="locate-button" onClick={resetMap} aria-label="Ku noqo bartamaha Bosaso">
        <span aria-hidden="true">◎</span>
      </button>
      <div className="map-help">Laba farood ku zoom garee, leexi ama janjeeri</div>
    </div>
  );
}

export default function App() {
  const [listings, setListings] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [propertyType, setPropertyType] = useState('all');

  useEffect(() => {
    let active = true;

    async function loadListings() {
      if (!supabase) {
        setError('Supabase lama xirin. Ku dar URL iyo Publishable Key gudaha Cloudflare Environment Variables.');
        setLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('properties')
        .select('*')
        .eq('status', 'available')
        .order('created_at', { ascending: false });

      if (!active) return;
      if (fetchError) setError(`Guryaha lama soo qaadi karin: ${fetchError.message}`);
      else setListings(data || []);
      setLoading(false);
    }

    loadListings();
    return () => { active = false; };
  }, []);

  const filteredListings = useMemo(() => listings.filter(home => {
    const text = [home.title, home.district, home.address].filter(Boolean).join(' ').toLowerCase();
    const matchesSearch = !query || text.includes(query.toLowerCase());
    const matchesType = propertyType === 'all' || home.property_type === propertyType;
    return matchesSearch && matchesType;
  }), [listings, query, propertyType]);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark">K</div>
        <div className="brand">
          <strong>KIRO <span>BOSASO</span></strong>
          <small>Gurigaaga ka hel map-ka</small>
        </div>
        <button className="search-toggle" onClick={() => setSearchOpen(value => !value)}>
          ☷ <span>Raadi</span>
        </button>
      </header>

      {searchOpen && (
        <section className="search-panel">
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Raadi xaafad ama cinwaan..."
            aria-label="Raadi guri"
          />
          <select value={propertyType} onChange={event => setPropertyType(event.target.value)} aria-label="Nooca guriga">
            <option value="all">Dhammaan noocyada</option>
            <option value="room">Qol</option>
            <option value="family_house">Guri family</option>
            <option value="apartment">Apartment</option>
          </select>
          <button onClick={() => { setQuery(''); setPropertyType('all'); }}>Nadiifi</button>
        </section>
      )}

      <section className="map-section">
        <MapView listings={filteredListings} onSelect={setSelected} />
        <div className="map-count">{loading ? '...' : `${filteredListings.length} guri oo bannaan`}</div>
      </section>

      {error && <div className="notice" role="status">{error}</div>}

      {!loading && !error && listings.length === 0 && (
        <section className="empty-state">
          <div className="empty-icon">⌂</div>
          <h2>Weli guryo lama soo gelin</h2>
          <p>Marka admin-ku guryo diiwaangeliyo, waxay ka soo muuqan doonaan map-kan.</p>
        </section>
      )}

      {selected && (
        <div className="sheet-backdrop" onClick={() => setSelected(null)}>
          <article className="property-sheet" onClick={event => event.stopPropagation()}>
            <button className="close-sheet" onClick={() => setSelected(null)} aria-label="Xir faahfaahinta">×</button>
            {selected.cover_image_url
              ? <img className="property-photo" src={selected.cover_image_url} alt={selected.title} />
              : <div className="photo-placeholder">⌂</div>}
            <div className="sheet-content">
              <div className="eyebrow">{selected.district || 'Bosaso'} · {selected.property_type}</div>
              <h2>{selected.title}</h2>
              <div className="rent">${Number(selected.monthly_rent || 0).toLocaleString()} <small>/ bishii</small></div>
              <p>{selected.description || 'Faahfaahin dheeraad ah laguma darin.'}</p>
              <div className="facts">
                <span>🛏 {selected.bedrooms ?? '—'} qol</span>
                <span>🚿 {selected.bathrooms ?? '—'} musqul</span>
                <span>📐 {selected.area_sqm ? `${selected.area_sqm} m²` : '—'}</span>
              </div>
              {selected.address && <p className="address">⌖ {selected.address}</p>}
              {selected.ai_3d_image_url
                ? <a className="primary-action" href={selected.ai_3d_image_url} target="_blank" rel="noreferrer">Eeg muuqaalka AI 3D</a>
                : <div className="coming-soon">Muuqaalka AI 3D wali looma diyaarin gurigan.</div>}
            </div>
          </article>
        </div>
      )}

      <footer className="bottom-note">Hybrid satellite map · Zoom · Rotate · Tilt · Pan</footer>
    </main>
  );
}