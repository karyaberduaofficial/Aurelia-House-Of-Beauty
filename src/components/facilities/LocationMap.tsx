import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LocationMapProps {
  brandName: string;
  address: string;
  hoursWeekday: string;
  hoursSunday: string;
  latitude: number;
  longitude: number;
}

export function LocationMap({
  brandName,
  address,
  hoursWeekday,
  hoursSunday,
  latitude,
  longitude,
}: LocationMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mapRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: [latitude, longitude],
      zoom: 16,
      scrollWheelZoom: true,
      zoomControl: true,
      dragging: true,
      tapHold: true,
    });

    // Crisp, free OpenStreetMap tiles (zero API key watermark, full street detail for Bukit Cimanggu, Bogor)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    // Custom high-contrast brand Rose marker
    const customIcon = L.divIcon({
      className: 'aurelia-map-pin',
      html: `<div style="width:36px;height:36px;border-radius:50% 50% 50% 0;background:#B97883;border:3px solid #FFFFFF;transform:rotate(-45deg);box-shadow:0 4px 12px rgba(70,55,53,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:10px;height:10px;border-radius:50%;background:#FFFFFF;transform:rotate(45deg);"></div></div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 36],
      popupAnchor: [0, -34],
    });

    const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
    const marker = L.marker([latitude, longitude], { icon: customIcon }).addTo(map);

    marker.bindPopup(
      `<div style="font-family:DM Sans,Inter,sans-serif;color:#463735;min-width:210px;line-height:1.45;">
        <div style="font-weight:700;font-size:13px;color:#463735;">${brandName}</div>
        <div style="font-size:11.5px;color:#6B5A57;margin-top:4px;">${address}</div>
        <div style="font-size:11px;color:#7C6B68;margin-top:6px;">${hoursWeekday}<br/>${hoursSunday}</div>
        <a href="${directionsUrl}" target="_blank" rel="noopener noreferrer"
           style="display:inline-block;margin-top:8px;background:#B97883;color:#FFFFFF;padding:6px 12px;border-radius:8px;font-size:11.5px;font-weight:600;text-decoration:none;">
          Buka Petunjuk Arah →
        </a>
      </div>`,
      { autoPan: true, autoPanPadding: [24, 24] }
    );

    marker.bindTooltip(`${brandName} · Klik marker untuk detail`, {
      direction: 'top',
      offset: [0, -34],
    });

    return () => {
      map.remove();
    };
  }, [brandName, address, hoursWeekday, hoursSunday, latitude, longitude]);

  return (
    <div
      ref={mapRef}
      aria-label={`Peta interaktif lokasi ${brandName}`}
      className="h-72 w-full overflow-hidden rounded-xl border border-[#E8DFD7] sm:h-80"
    />
  );
}
