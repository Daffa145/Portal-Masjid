"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type L from "leaflet";

interface LocationMapProps {
  latitude: number;
  longitude: number;
  mosqueName: string;
  fillHeight?: boolean;
}

export function LocationMap({
  latitude,
  longitude,
  mosqueName,
  fillHeight = false,
}: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      const el = containerRef.current as (HTMLDivElement & { _leaflet_id?: number }) | null;
      if (!el || mapRef.current || el._leaflet_id) return;

      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const targetEl = containerRef.current as HTMLDivElement & { _leaflet_id?: number };
      if (targetEl._leaflet_id) return;

      const icon = leaflet.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
      });

      const map = leaflet.map(targetEl, { scrollWheelZoom: false }).setView([latitude, longitude], 15);
      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap",
        })
        .addTo(map);

      leaflet.marker([latitude, longitude], { icon }).addTo(map).bindPopup(mosqueName);

      mapRef.current = map;
      setTimeout(() => map.invalidateSize(), 100);
    }

    initMap();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      if (containerRef.current) {
        delete (containerRef.current as HTMLDivElement & { _leaflet_id?: number })._leaflet_id;
      }
    };
  }, [latitude, longitude, mosqueName]);

  return (
    <div className={`relative z-0 ${fillHeight ? "flex h-full flex-1 flex-col gap-3" : "space-y-2"}`}>
      <div
        ref={containerRef}
        className={`relative z-0 w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] ${
          fillHeight ? "min-h-[340px] flex-1 lg:min-h-[430px]" : "h-44"
        }`}
      />
      <a
        href={`https://www.google.com/maps?q=${latitude},${longitude}`}
        target="_blank"
        rel="noreferrer"
        className="inline-block w-fit text-xs font-medium text-[var(--accent-primary)] hover:underline"
      >
        Buka di Google Maps &rarr;
      </a>
    </div>
  );
}
