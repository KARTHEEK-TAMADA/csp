import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { LocateFixed } from 'lucide-react';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});

function createColoredPin(color = '#1e40af') {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="width:24px;height:24px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12]
  });
}

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (typeof lat === 'number' && typeof lng === 'number') {
      map.setView([lat, lng], map.getZoom(), { animate: true });
    }
  }, [lat, lng, map]);
  return null;
}

function ClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    }
  });
  return null;
}

export function MapLocationPicker({
  latitude,
  longitude,
  onChange,
  onGeoError,
  height = '230px'
}) {
  const lat = Number(latitude) || 16.4307;
  const lng = Number(longitude) || 80.5681;

  const eventHandlers = useMemo(
    () => ({
      dragend(e) {
        const pos = e.target.getLatLng();
        onChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      }
    }),
    [onChange]
  );

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      if (onGeoError) onGeoError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange(Number(pos.coords.latitude.toFixed(6)), Number(pos.coords.longitude.toFixed(6)));
      },
      (err) => {
        if (onGeoError) {
          onGeoError(err.message || 'Location permission denied. You can click directly on the map.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          Click anywhere on the map or drag the marker to pinpoint the exact issue location.
        </p>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-50 text-navy-700 border border-sky-200 hover:bg-sky-100 transition-colors"
        >
          <LocateFixed className="w-3.5 h-3.5" />
          Use Current Location
        </button>
      </div>

      <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm" style={{ height }}>
        <MapContainer center={[lat, lng]} zoom={15} className="w-full h-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <RecenterMap lat={lat} lng={lng} />
          <ClickHandler onSelect={onChange} />
          <Marker position={[lat, lng]} draggable eventHandlers={eventHandlers} />
        </MapContainer>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
        <div>
          <span className="text-slate-500">Latitude:</span>{' '}
          <span className="font-mono font-semibold text-slate-800">{lat}</span>
        </div>
        <div>
          <span className="text-slate-500">Longitude:</span>{' '}
          <span className="font-mono font-semibold text-slate-800">{lng}</span>
        </div>
      </div>
    </div>
  );
}

function FitIssuesBounds({ issues, fallbackLat, fallbackLng, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (issues.length > 1) {
      const bounds = L.latLngBounds(
        issues.map((i) => [Number(i.latitude), Number(i.longitude)])
      );
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
      }
    } else if (issues.length === 1) {
      map.setView([Number(issues[0].latitude), Number(issues[0].longitude)], zoom);
    } else {
      map.setView([fallbackLat, fallbackLng], zoom);
    }
  }, [issues, fallbackLat, fallbackLng, zoom, map]);
  return null;
}

export function IssueMapViewer({
  issues = [],
  centerLat = 16.4307,
  centerLng = 80.5681,
  zoom = 13,
  height = '270px',
  onSelectIssue
}) {
  const emergencyPin = useMemo(() => createColoredPin('#dc2626'), []);
  const pendingPin = useMemo(() => createColoredPin('#d97706'), []);
  const completedPin = useMemo(() => createColoredPin('#059669'), []);
  const defaultPin = useMemo(() => createColoredPin('#1e40af'), []);

  const firstIssue = issues[0];
  const center = firstIssue
    ? [Number(firstIssue.latitude), Number(firstIssue.longitude)]
    : [centerLat, centerLng];

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm" style={{ height }}>
      <MapContainer center={center} zoom={zoom} className="w-full h-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitIssuesBounds issues={issues} fallbackLat={centerLat} fallbackLng={centerLng} zoom={zoom} />
        {issues.map((issue) => {
          const icon =
            issue.priority === 'Emergency'
              ? emergencyPin
              : issue.status === 'Completed'
                ? completedPin
                : issue.status === 'Pending'
                  ? pendingPin
                  : defaultPin;

          return (
            <Marker
              key={issue._id}
              position={[Number(issue.latitude), Number(issue.longitude)]}
              icon={icon}
            >
              <Popup>
                <div className="min-w-[180px] space-y-1">
                  <p className="text-xs font-bold text-slate-900">{issue.complaintCode}</p>
                  <p className="text-sm font-semibold text-slate-800">{issue.title}</p>
                  <p className="text-xs text-slate-600">
                    {issue.category} •{' '}
                    <span className={issue.priority === 'Emergency' ? 'text-red-600 font-bold' : ''}>
                      {issue.priority}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600">Status: {issue.status}</p>
                  {onSelectIssue && (
                    <button
                      type="button"
                      onClick={() => onSelectIssue(issue)}
                      className="mt-1 text-xs font-semibold text-navy-700 underline"
                    >
                      Open Issue Details
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
