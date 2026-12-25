import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng, 'map');
    },
  });
  return null;
}

function Recenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      map.setView([lat, lng], map.getZoom(), { animate: true });
    }
  }, [lat, lng, map]);
  return null;
}

export default function LocationPicker({ latitude, longitude, onPick }) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  const hasPoint = Number.isFinite(lat) && Number.isFinite(lng);
  const center = hasPoint ? [lat, lng] : [16.5062, 80.6480]; // Andhra Pradesh (Vijayawada) default view

  return (
    <div className="location-picker">
      <MapContainer center={center} zoom={hasPoint ? 13 : 7} style={{ height: 320, width: '100%', borderRadius: '12px' }} scrollWheelZoom={true}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={onPick} />
        {hasPoint && <Marker position={[lat, lng]} />}
        {hasPoint && <Recenter lat={lat} lng={lng} />}
      </MapContainer>
      <div className="small text-muted mt-2">
        {hasPoint ? (
          <span>Selected: <strong>{lat.toFixed(6)}</strong>, <strong>{lng.toFixed(6)}</strong> (lat, lng)</span>
        ) : (
          <span>Click on the map to set your farm location, or use GPS / manual entry below.</span>
        )}
      </div>
    </div>
  );
}
