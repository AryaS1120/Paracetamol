import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatDistanceBand } from '../../lib/appointmentsExport';

export interface CityMapDoctor {
  name: string;
  speciality: string;
  city: string;
  distance_km: number | null;
  is_demo?: boolean;
  online_available?: boolean;
}

interface ApprovedDoctorsCityMapProps {
  doctors: CityMapDoctor[];
  selectedCity: string;
  onSelectCity: (city: string) => void;
}

/**
 * Public city-center coordinates ONLY.
 * Privacy rule: NEVER plot or read exact doctor latitude, longitude, or clinic_address.
 */
const PUBLIC_CITY_CENTERS: Record<string, { label: string; lat: number; lng: number }> = {
  pune: { label: 'Pune', lat: 18.5204, lng: 73.8567 },
  mumbai: { label: 'Mumbai', lat: 19.076, lng: 72.8777 },
  nashik: { label: 'Nashik', lat: 19.9975, lng: 73.7898 },
  nagpur: { label: 'Nagpur', lat: 21.1458, lng: 79.0882 },
  bengaluru: { label: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  bangalore: { label: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  delhi: { label: 'Delhi', lat: 28.6139, lng: 77.209 },
  hyderabad: { label: 'Hyderabad', lat: 17.385, lng: 78.4867 },
};

const MAHARASHTRA_CENTER: [number, number] = [19.05, 73.55];

interface CityCluster {
  key: string;
  label: string;
  lat: number;
  lng: number;
  count: number;
  closestBand: string | null;
  specialities: string[];
}

function createCityBadgeIcon(count: number, active: boolean) {
  const bg = active ? '#A84B2B' : '#2A2B2F';
  return L.divIcon({
    className: 'paracetamol-city-pin',
    html: `<span style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:${bg};color:#FFFDF9;font-weight:700;font-size:14px;border:3px solid #FFFDF9;box-shadow:0 2px 8px rgba(42,43,47,0.35);">${count}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

export function ApprovedDoctorsCityMap({
  doctors,
  selectedCity,
  onSelectCity,
}: ApprovedDoctorsCityMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectCityRef = useRef(onSelectCity);
  onSelectCityRef.current = onSelectCity;

  const cityClusters = useMemo<CityCluster[]>(() => {
    const map = new Map<string, CityCluster & { minDist: number | null }>();

    for (const doc of doctors) {
      const normalized = doc.city.trim().toLowerCase();
      const center = PUBLIC_CITY_CENTERS[normalized];
      if (!center) continue;

      const existing = map.get(normalized);
      const bandDist =
        typeof doc.distance_km === 'number' && Number.isFinite(doc.distance_km)
          ? doc.distance_km
          : null;

      if (!existing) {
        map.set(normalized, {
          key: normalized,
          label: center.label,
          lat: center.lat,
          lng: center.lng,
          count: 1,
          minDist: bandDist,
          closestBand: formatDistanceBand(bandDist),
          specialities: doc.speciality ? [doc.speciality] : [],
        });
      } else {
        existing.count += 1;
        if (bandDist !== null && (existing.minDist === null || bandDist < existing.minDist)) {
          existing.minDist = bandDist;
          existing.closestBand = formatDistanceBand(bandDist);
        }
        if (doc.speciality && !existing.specialities.includes(doc.speciality)) {
          existing.specialities.push(doc.speciality);
        }
      }
    }

    return Array.from(map.values()).map(({ minDist: _ignored, ...rest }) => rest);
  }, [doctors]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: MAHARASHTRA_CENTER,
      zoom: 7,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    // Follows OpenStreetMap Tile Usage Policy: standard tile URL, maxZoom 18, visible attribution
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    for (const cluster of cityClusters) {
      const isSelected = selectedCity.trim().toLowerCase() === cluster.key;
      const marker = L.marker([cluster.lat, cluster.lng], {
        icon: createCityBadgeIcon(cluster.count, isSelected),
      });

      const bandLine = cluster.closestBand ? `<br/>Distance: ${cluster.closestBand}` : '';
      const specLine =
        cluster.specialities.length > 0
          ? `<br/>${cluster.specialities.slice(0, 3).join(', ')}`
          : '';

      marker.bindPopup(
        `<strong>${cluster.label}</strong> (${cluster.count} approved ${
          cluster.count === 1 ? 'doctor' : 'doctors'
        })${bandLine}${specLine}<br/><em>City area only — exact clinic location stays private.</em>`,
      );

      marker.on('click', () => {
        onSelectCityRef.current(isSelected ? '' : cluster.label);
      });

      marker.addTo(group);
    }

    if (cityClusters.length === 1) {
      map.setView([cityClusters[0].lat, cityClusters[0].lng], 10);
    } else if (cityClusters.length > 1) {
      const bounds = L.latLngBounds(cityClusters.map((c) => [c.lat, c.lng] as [number, number]));
      map.fitBounds(bounds.pad(0.35), { maxZoom: 10 });
    }
  }, [cityClusters, selectedCity]);

  return (
    <section
      aria-labelledby="city-map-heading"
      className="rounded-[28px] border border-border-subtle bg-card p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="city-map-heading" className="type-heading text-ink">
            Approved doctors by city
          </h2>
          <p className="mt-1 max-w-[60ch] type-caption text-muted">
            Pins show city areas and coarse distance bands only — exact clinic coordinates are never
            shown on the map.
          </p>
        </div>
        {selectedCity && (
          <button
            type="button"
            onClick={() => onSelectCity('')}
            className="inline-flex min-h-[44px] items-center rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-ink hover:bg-subtle"
          >
            Show all cities
          </button>
        )}
      </div>

      {cityClusters.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by city">
          {cityClusters.map((cluster) => {
            const isSelected = selectedCity.trim().toLowerCase() === cluster.key;
            return (
              <button
                key={cluster.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectCity(isSelected ? '' : cluster.label)}
                className={[
                  'inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 type-caption font-bold transition-colors',
                  isSelected
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-border-subtle bg-canvas text-ink hover:bg-subtle',
                ].join(' ')}
              >
                <span>
                  {cluster.label} ({cluster.count})
                </span>
                {cluster.closestBand && (
                  <span className="text-[13px] opacity-90">· {cluster.closestBand}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div
        ref={containerRef}
        role="region"
        aria-label="OpenStreetMap showing approved doctors grouped by city"
        className="h-[260px] w-full overflow-hidden rounded-[20px] border border-border-subtle bg-canvas"
      />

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
        contributors. City hubs only; no exact clinic locations are exposed.
      </p>
    </section>
  );
}
