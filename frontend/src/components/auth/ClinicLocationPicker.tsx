import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface ClinicLocationPickerProps {
  latitude: number | null;
  longitude: number | null;
  onChange: (lat: number | null, lng: number | null) => void;
}

const CITY_PRESETS: { label: string; lat: number; lng: number }[] = [
  { label: 'Pune', lat: 18.5204, lng: 73.8567 },
  { label: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { label: 'Nagpur', lat: 21.1458, lng: 79.0882 },
  { label: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { label: 'Delhi', lat: 28.6139, lng: 77.209 },
  { label: 'Hyderabad', lat: 17.385, lng: 78.4867 },
];

const DEFAULT_CENTER: [number, number] = [18.5204, 73.8567];

function createClinicPinIcon() {
  return L.divIcon({
    className: 'paracetamol-clinic-pin',
    html: '<span style="display:block;width:22px;height:22px;border-radius:9999px;background:#A84B2B;border:3px solid #FFFDF9;box-shadow:0 2px 6px rgba(42,43,47,0.35);"></span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export function ClinicLocationPicker({
  latitude,
  longitude,
  onChange,
}: ClinicLocationPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const initialCenter: [number, number] =
      latitude !== null && longitude !== null ? [latitude, longitude] : DEFAULT_CENTER;

    const map = L.map(el, {
      center: initialCenter,
      zoom: 12,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    // Follows OpenStreetMap Tile Usage Policy: standard tile URL, maxZoom 19, visible attribution
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    map.on('click', (evt: L.LeafletMouseEvent) => {
      const nextLat = Number(evt.latlng.lat.toFixed(5));
      const nextLng = Number(evt.latlng.lng.toFixed(5));
      onChangeRef.current(nextLat, nextLng);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (latitude === null || longitude === null) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    if (!markerRef.current) {
      const marker = L.marker([latitude, longitude], {
        draggable: true,
        icon: createClinicPinIcon(),
      }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onChangeRef.current(Number(pos.lat.toFixed(5)), Number(pos.lng.toFixed(5)));
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([latitude, longitude]);
    }
  }, [latitude, longitude]);

  const jumpToCity = (lat: number, lng: number) => {
    mapRef.current?.setView([lat, lng], 12);
    onChange(lat, lng);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-caption font-bold text-ink">
          Clinic location on map (click or drag pin)
        </p>
        {latitude !== null && longitude !== null && (
          <button
            type="button"
            onClick={() => onChange(null, null)}
            className="min-h-[40px] rounded-full border border-border-subtle bg-card px-3 text-[14px] font-bold text-muted hover:text-ink"
          >
            Clear pin
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5" aria-label="Jump map to city">
        {CITY_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => jumpToCity(preset.lat, preset.lng)}
            className="min-h-[38px] rounded-full border border-border-subtle bg-card px-3 text-[13px] font-bold text-ink hover:bg-canvas"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div
        ref={containerRef}
        role="application"
        aria-label="Interactive OpenStreetMap clinic location picker"
        className="h-[240px] w-full overflow-hidden rounded-[16px] border border-border-subtle bg-canvas"
      />

      <p className="text-[13px] text-muted">
        {latitude !== null && longitude !== null
          ? `Pinned clinic coordinates: ${latitude}, ${longitude} (not returned to patients or public search; used to compute a coarse distance band).`
          : 'Click on the map to pin your clinic so nearby patients can see a coarse distance band.'}
      </p>
      <p className="text-[12px] text-muted">
        Map tiles by{' '}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="underline text-ink"
        >
          OpenStreetMap
        </a>{' '}
        contributors.
      </p>
    </div>
  );
}
