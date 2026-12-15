"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import type L from "leaflet";

interface MapPickerProps {
  initialLat?: number | null;
  initialLng?: number | null;
  onLocationFound?: (info: { name?: string; address?: string }) => void;
}

export function MapPicker({ initialLat, initialLng, onLocationFound }: MapPickerProps) {
  const hasInitial =
    typeof initialLat === "number" &&
    Number.isFinite(initialLat) &&
    typeof initialLng === "number" &&
    Number.isFinite(initialLng);

  const containerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof L | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const iconRef = useRef<L.Icon | null>(null);

  const [lat, setLat] = useState<string>(hasInitial ? String(initialLat) : "");
  const [lng, setLng] = useState<string>(hasInitial ? String(initialLng) : "");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const upsertMarker = (nextLat: number, nextLng: number, zoom?: number) => {
    if (!mapRef.current || !leafletRef.current || !iconRef.current) return;
    if (markerRef.current) {
      markerRef.current.setLatLng([nextLat, nextLng]);
    } else {
      const marker = leafletRef.current
        .marker([nextLat, nextLng], { draggable: true, icon: iconRef.current })
        .addTo(mapRef.current);
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        setLat(String(Number(pos.lat.toFixed(6))));
        setLng(String(Number(pos.lng.toFixed(6))));
      });
      markerRef.current = marker;
    }
    if (zoom) {
      mapRef.current.setView([nextLat, nextLng], zoom);
    }
  };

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

      leafletRef.current = leaflet;
      iconRef.current = icon;

      // Jika belum ada koordinat tersimpan, tampilkan wilayah Indonesia tanpa marker
      const map = leaflet
        .map(targetEl)
        .setView(hasInitial ? [initialLat!, initialLng!] : [-2.5, 118], hasInitial ? 15 : 5);

      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap",
        })
        .addTo(map);

      mapRef.current = map;

      setTimeout(() => {
        map.invalidateSize();
      }, 100);

      if (hasInitial) {
        upsertMarker(initialLat!, initialLng!);
      }

      map.on("click", (e: L.LeafletMouseEvent) => {
        const nextLat = Number(e.latlng.lat.toFixed(6));
        const nextLng = Number(e.latlng.lng.toFixed(6));
        setLat(String(nextLat));
        setLng(String(nextLng));
        upsertMarker(nextLat, nextLng);
      });
    }

    initMap();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
      if (containerRef.current) {
        delete (containerRef.current as HTMLDivElement & { _leaflet_id?: number })._leaflet_id;
      }
    };
  }, [hasInitial, initialLat, initialLng]);

  const handleManualChange = (nextLatStr: string, nextLngStr: string) => {
    setLat(nextLatStr);
    setLng(nextLngStr);
    const nLat = Number(nextLatStr);
    const nLng = Number(nextLngStr);
    if (nextLatStr !== "" && nextLngStr !== "" && Number.isFinite(nLat) && Number.isFinite(nLng)) {
      upsertMarker(nLat, nLng, 15);
    }
  };

  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(query)}&limit=1`
      );
      const data = (await res.json()) as Array<{
        lat: string;
        lon: string;
        name?: string;
        display_name?: string;
      }>;
      if (!data.length) {
        setSearchError("Lokasi tidak ditemukan.");
      } else {
        const result = data[0];
        const nextLat = Number(parseFloat(result.lat).toFixed(6));
        const nextLng = Number(parseFloat(result.lon).toFixed(6));
        setLat(String(nextLat));
        setLng(String(nextLng));
        upsertMarker(nextLat, nextLng, 16);
        onLocationFound?.({
          name: result.name || undefined,
          address: result.display_name || undefined,
        });
      }
    } catch {
      setSearchError("Gagal mencari lokasi.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSearch();
            }
          }}
          placeholder="Cari nama masjid atau alamat..."
          className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
        />
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-60"
        >
          <Search className="h-3.5 w-3.5" />
          <span>{searching ? "Mencari..." : "Cari"}</span>
        </button>
      </div>

      {searchError && <p className="text-xs text-[var(--status-danger)]">{searchError}</p>}

      <div
        ref={containerRef}
        className="h-72 w-full overflow-hidden rounded-lg border border-[var(--border-subtle)]"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Latitude
          </label>
          <input
            name="latitude"
            type="number"
            step="any"
            placeholder="Belum dipilih"
            value={lat}
            onChange={(e) => handleManualChange(e.target.value, lng)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Longitude
          </label>
          <input
            name="longitude"
            type="number"
            step="any"
            placeholder="Belum dipilih"
            value={lng}
            onChange={(e) => handleManualChange(lat, e.target.value)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
      </div>
    </div>
  );
}
