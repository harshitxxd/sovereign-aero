import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, useMap, ZoomControl } from 'react-leaflet';
import L from 'leaflet';

// Map tile themes (all 100% free, public, keyless & vibrant)
const MAP_THEMES = {
  satellite: {
    name: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, Maxar, Earthstar Geographics'
  },
  topo: {
    name: 'Topo',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, HERE, Garmin, Intermap, USGS'
  },
  osm: {
    name: 'Streets',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors'
  },
  natgeo: {
    name: 'Atlas',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; National Geographic Society, Esri'
  }
};

// Interpolate points along great circle arc for realistic aviation route curve
function interpolateGreatCircle(lat1, lon1, lat2, lon2, numPoints = 50) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;

  const phi1 = toRad(lat1);
  const lambda1 = toRad(lon1);
  const phi2 = toRad(lat2);
  const lambda2 = toRad(lon2);

  const d = 2 * Math.asin(Math.sqrt(
    Math.sin((phi2 - phi1) / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin((lambda2 - lambda1) / 2) ** 2
  ));

  if (d === 0) return [[lat1, lon1], [lat2, lon2]];

  const points = [];
  for (let i = 0; i <= numPoints; i++) {
    const f = i / numPoints;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);

    const x = A * Math.cos(phi1) * Math.cos(lambda1) + B * Math.cos(phi2) * Math.cos(lambda2);
    const y = A * Math.cos(phi1) * Math.sin(lambda1) + B * Math.cos(phi2) * Math.sin(lambda2);
    const z = A * Math.sin(phi1) + B * Math.sin(phi2);

    const phi = Math.atan2(z, Math.sqrt(x * x + y * y));
    const lambda = Math.atan2(y, x);

    points.push([toDeg(phi), toDeg(lambda)]);
  }
  return points;
}

// Custom Leaflet DivIcons with vivid glow badges
const createAirportIcon = (code, city, type = 'origin') => {
  const isOrigin = type === 'origin';
  const isStop = type === 'stop';

  let borderColor = '#38BDF8'; // Sky Blue
  let badgeText = 'DEP';
  let badgeColor = '#0369A1';

  if (!isOrigin && !isStop) {
    borderColor = '#10B981'; // Emerald Green
    badgeText = 'ARR';
    badgeColor = '#047857';
  } else if (isStop) {
    borderColor = '#F59E0B'; // Amber Orange
    badgeText = 'STOP';
    badgeColor = '#B45309';
  }

  return L.divIcon({
    className: 'custom-airport-pin',
    html: `
      <div style="
        display: flex;
        flex-direction: column;
        align-items: center;
        transform: translate(-50%, -100%);
        cursor: pointer;
      ">
        <div style="
          background: rgba(10, 17, 40, 0.95);
          border: 2px solid ${borderColor};
          padding: 4px 8px;
          border-radius: 8px;
          box-shadow: 0 4px 15px ${borderColor}88, 0 0 20px ${borderColor}44;
          display: flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
        ">
          <span style="
            background: ${badgeColor};
            color: #FFFFFF;
            font-size: 9px;
            font-weight: 800;
            padding: 2px 4px;
            border-radius: 4px;
            letter-spacing: 0.05em;
          ">${badgeText}</span>
          <span style="
            font-family: 'Cinzel', serif;
            font-weight: 700;
            font-size: 13px;
            color: #FFFFFF;
            text-shadow: 0 1px 2px rgba(0,0,0,0.8);
          ">${code}</span>
        </div>
        <div style="
          width: 0; 
          height: 0; 
          border-left: 6px solid transparent;
          border-right: 6px solid transparent;
          border-top: 8px solid ${borderColor};
          margin-top: -1px;
        "></div>
        <div style="
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: ${borderColor};
          box-shadow: 0 0 12px ${borderColor};
          margin-top: 2px;
        "></div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
};

// Plane icon for waypoint along flight route
const createJetMidwayIcon = () => {
  return L.divIcon({
    className: 'jet-midway-marker',
    html: `
      <div style="
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: radial-gradient(circle, #F59E0B 0%, #D97706 70%, #0A1128 100%);
        border: 2px solid #FDE68A;
        box-shadow: 0 0 20px #F59E0B, 0 0 40px #F59E0B88;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: pulse 2s infinite;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" stroke="#0A1128" stroke-width="1.5">
          <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
        </svg>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17]
  });
};

function MapAutoBounds({ bounds }) {
  const map = useMap();
  useEffect(() => {
    if (bounds && bounds.length > 0) {
      map.invalidateSize();
      const frame = window.requestAnimationFrame(() => {
        map.fitBounds(L.latLngBounds(bounds), {
          paddingTopLeft: [48, 72],
          paddingBottomRight: [48, 48],
          maxZoom: 7,
          animate: false
        });
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [bounds, map]);
  return null;
}

export default function FlightRouteMap({ origin, destination, fuelStops = [], distanceNm = 0, flightTimeHours = 0 }) {
  const hasRoute = origin && destination && origin.latitude && destination.latitude;
  const [selectedTheme, setSelectedTheme] = useState('osm');

  // Real-time calculation if distance isn't passed from external quotes yet
  const computedDist = useMemo(() => {
    if (distanceNm > 0) return distanceNm;
    if (!hasRoute) return 0;
    const toRad = (d) => (d * Math.PI) / 180;
    const phi1 = toRad(origin.latitude);
    const phi2 = toRad(destination.latitude);
    const dphi = toRad(destination.latitude - origin.latitude);
    const dlambda = toRad(destination.longitude - origin.longitude);
    const a = Math.sin(dphi / 2) ** 2 + Math.cos(phi1) * Math.cos(phi2) * Math.sin(dlambda / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
    return Math.round(3440.065 * c * 10) / 10;
  }, [origin, destination, distanceNm, hasRoute]);

  const computedHours = useMemo(() => {
    if (flightTimeHours > 0) return flightTimeHours;
    if (computedDist <= 0) return 0;
    return Math.round(((computedDist / 450) + 0.5) * 100) / 100;
  }, [computedDist, flightTimeHours]);

  // Build route segments & midpoint (supports 0, 1, or multiple fuel stops, and splits across antimeridian ±180°)
  const { polylineSegments, mapBounds, stopsList, midpoint } = useMemo(() => {
    if (!hasRoute) return { polylineSegments: [], mapBounds: [], stopsList: [], midpoint: null };

    const stops = Array.isArray(fuelStops) ? fuelStops : [];
    const waypoints = [origin, ...stops, destination];
    let coords = [];

    for (let i = 0; i < waypoints.length - 1; i++) {
      const seg = interpolateGreatCircle(
        waypoints[i].latitude,
        waypoints[i].longitude,
        waypoints[i + 1].latitude,
        waypoints[i + 1].longitude,
        stops.length > 0 ? 35 : 50
      );
      coords = [...coords, ...seg];
    }

    // Split polyline whenever longitude jumps > 180° (antimeridian crossing)
    const segments = [];
    let currentSeg = [];
    for (let i = 0; i < coords.length; i++) {
      if (i > 0 && Math.abs(coords[i][1] - coords[i - 1][1]) > 180) {
        if (currentSeg.length > 1) segments.push(currentSeg);
        currentSeg = [coords[i]];
      } else {
        currentSeg.push(coords[i]);
      }
    }
    if (currentSeg.length > 0) segments.push(currentSeg);

    const allPoints = waypoints.map((w) => [w.latitude, w.longitude]);
    const midIdx = Math.floor(coords.length / 2);
    const mid = coords[midIdx] || null;

    return {
      polylineSegments: segments,
      mapBounds: allPoints,
      stopsList: stops,
      midpoint: mid
    };
  }, [origin, destination, fuelStops, hasRoute]);

  const defaultCenter = [39.8283, -98.5795]; // US Center
  const currentTile = MAP_THEMES[selectedTheme] || MAP_THEMES.satellite;

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-lg bg-white">
      {/* Flight Stats Telemetry Strip (above map so nothing overlaps pins or theme switcher) */}
      {hasRoute && (
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-blue-700 block uppercase tracking-wider text-[10px] font-bold">Great-Circle</span>
              <span className="font-bold font-mono text-slate-900 text-sm">{computedDist.toLocaleString()} NM</span>
            </div>
            <div className="h-6 w-px bg-slate-200" />
            <div>
              <span className="text-emerald-700 block uppercase tracking-wider text-[10px] font-bold">Est. Flight Time</span>
              <span className="font-bold font-mono text-slate-900 text-sm">
                {Math.floor(computedHours)}h {Math.round((computedHours % 1) * 60)}m
              </span>
            </div>
          </div>
          {stopsList.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
              <span className="text-amber-700 uppercase tracking-wider text-[9px] font-bold mr-1.5">
                {stopsList.length > 1 ? `${stopsList.length} Stops:` : 'Fuel Stop:'}
              </span>
              <span className="font-semibold font-mono text-amber-900">
                {stopsList.map((s) => s.iata_code || s.icao_code).join(' → ')}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="relative w-full h-[410px] bg-slate-100">
        {/* Map Style Selector Pill (Top Right) */}
        <div className="absolute top-3 right-3 z-[400] bg-white/95 backdrop-blur-md p-1 rounded-xl border border-slate-200 flex items-center gap-0.5 text-xs shadow-lg">
        {Object.entries(MAP_THEMES).map(([key, t]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSelectedTheme(key)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap ${
              selectedTheme === key
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>

      <MapContainer
        center={hasRoute ? [origin.latitude, origin.longitude] : defaultCenter}
        zoom={hasRoute ? 5 : 3}
        zoomControl={false}
        scrollWheelZoom={true}
        minZoom={2}
        maxBounds={[[-85, -180], [85, 180]]}
        maxBoundsViscosity={1}
        className="h-full w-full"
      >
        <ZoomControl position="bottomright" />
        <TileLayer
          key={selectedTheme}
          attribution={currentTile.attribution}
          url={currentTile.url}
          maxZoom={18}
          noWrap={true}
          eventHandlers={{
            tileerror: () => {
              if (selectedTheme !== 'osm') setSelectedTheme('osm');
            }
          }}
        />

        {hasRoute && (
          <>
            <MapAutoBounds bounds={mapBounds} />

            {/* Origin Airport Radar Ripple */}
            <CircleMarker
              center={[origin.latitude, origin.longitude]}
              radius={18}
              pathOptions={{
                color: '#38BDF8',
                fillColor: '#0284C7',
                fillOpacity: 0.35,
                weight: 2
              }}
            />

            {/* Destination Airport Radar Ripple */}
            <CircleMarker
              center={[destination.latitude, destination.longitude]}
              radius={18}
              pathOptions={{
                color: '#10B981',
                fillColor: '#059669',
                fillOpacity: 0.35,
                weight: 2
              }}
            />

            {/* Outer Glowing Cyan Shadow Route + Main Gold Path (split at antimeridian) */}
            {polylineSegments.map((seg, idx) => (
              <React.Fragment key={idx}>
                <Polyline
                  positions={seg}
                  pathOptions={{
                    color: '#00F0FF',
                    weight: 8,
                    opacity: 0.45,
                    lineCap: 'round',
                    lineJoin: 'round'
                  }}
                />
                <Polyline
                  positions={seg}
                  pathOptions={{
                    color: '#F59E0B',
                    weight: 4,
                    opacity: 0.95,
                    dashArray: stopsList.length > 0 ? '8, 8' : undefined,
                  }}
                />
              </React.Fragment>
            ))}

            {/* Midpoint Airborne Jet Icon */}
            {midpoint && (
              <Marker
                position={midpoint}
                icon={createJetMidwayIcon()}
                interactive={false}
              />
            )}

            {/* Origin Pin */}
            <Marker
              position={[origin.latitude, origin.longitude]}
              icon={createAirportIcon(origin.iata_code || origin.icao_code, origin.city, 'origin')}
            >
              <Popup>
                <div className="p-1.5 text-slate-900">
                  <div className="text-[10px] uppercase font-bold text-sky-600">Departure Airport</div>
                  <div className="font-bold text-sm text-slate-900">{origin.name}</div>
                  <div className="text-xs text-slate-600 font-semibold">{origin.city}, {origin.country}</div>
                  <div className="text-[11px] text-sky-700 font-mono mt-1 font-bold">
                    Coordinates: {origin.latitude.toFixed(2)}°, {origin.longitude.toFixed(2)}°
                  </div>
                </div>
              </Popup>
            </Marker>

            {/* Technical Fuel Stop Markers */}
            {stopsList.map((stop, idx) => (
              <Marker
                key={idx}
                position={[stop.latitude, stop.longitude]}
                icon={createAirportIcon(stop.iata_code || stop.icao_code, stop.city, 'stop')}
              >
                <Popup>
                  <div className="p-1.5 text-slate-900">
                    <div className="text-[10px] uppercase font-bold text-amber-600">Refueling Technical Stop</div>
                    <div className="font-bold text-sm">{stop.name} ({stop.icao_code})</div>
                    <div className="text-xs text-slate-600">{stop.city}, {stop.country}</div>
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Destination Pin */}
            <Marker
              position={[destination.latitude, destination.longitude]}
              icon={createAirportIcon(destination.iata_code || destination.icao_code, destination.city, 'destination')}
            >
              <Popup>
                <div className="p-1.5 text-slate-900">
                  <div className="text-[10px] uppercase font-bold text-emerald-600">Arrival Destination</div>
                  <div className="font-bold text-sm text-slate-900">{destination.name}</div>
                  <div className="text-xs text-slate-600 font-semibold">{destination.city}, {destination.country}</div>
                  <div className="text-[11px] text-emerald-700 font-mono mt-1 font-bold">
                    Coordinates: {destination.latitude.toFixed(2)}°, {destination.longitude.toFixed(2)}°
                  </div>
                </div>
              </Popup>
            </Marker>

          </>
        )}
        </MapContainer>
      </div>
    </div>
  );
}
