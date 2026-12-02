"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { Map as MlMap, Marker } from "maplibre-gl";
import { MapPinOff } from "lucide-react";
import { CITY_COORDS, MAP_STYLE, UKRAINE_CENTER } from "@/lib/map/config";

type Props = { lat: string; lng: string; city: string; onChange: (lat: string, lng: string) => void };
type MapLib = typeof import("maplibre-gl");

const valid = (lat: string, lng: string) => lat !== "" && lng !== "" && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));

/** Вибір точки на карті. Сервер усе одно заокруглює координати до ~165 м. */
export function LocationPicker({ lat, lng, city, onChange }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const libRef = useRef<MapLib | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const changeRef = useRef(onChange);
  const [ready, setReady] = useState(false);
  const [initial] = useState({ lat, lng, city });

  useEffect(() => {
    changeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ml = await import("maplibre-gl");
      if (cancelled || !container.current) return;
      libRef.current = ml;
      const hasPoint = valid(initial.lat, initial.lng);
      const cityCenter = CITY_COORDS[initial.city];
      const map = new ml.Map({
        container: container.current,
        style: MAP_STYLE,
        center: hasPoint ? [Number(initial.lng), Number(initial.lat)] : (cityCenter ?? UKRAINE_CENTER),
        zoom: hasPoint ? 15 : cityCenter ? 11 : 5.5,
        attributionControl: { compact: true },
      });
      map.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
      map.on("click", (e) => changeRef.current(e.lngLat.lat.toFixed(6), e.lngLat.lng.toFixed(6)));
      mapRef.current = map;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      markerRef.current?.remove();
      markerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [initial]);

  // Маркер відображає значення форми
  useEffect(() => {
    const map = mapRef.current;
    const ml = libRef.current;
    if (!ready || !map || !ml) return;
    if (!valid(lat, lng)) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    const pos: [number, number] = [Number(lng), Number(lat)];
    if (markerRef.current) markerRef.current.setLngLat(pos);
    else {
      const marker = new ml.Marker({ draggable: true, color: "#0b5d47" }).setLngLat(pos).addTo(map);
      marker.on("dragend", () => {
        const p = marker.getLngLat();
        changeRef.current(p.lat.toFixed(6), p.lng.toFixed(6));
      });
      markerRef.current = marker;
    }
  }, [ready, lat, lng]);

  // Зміна міста переносить карту, доки точку не обрано
  useEffect(() => {
    const target = CITY_COORDS[city];
    if (ready && target && !valid(lat, lng)) mapRef.current?.flyTo({ center: target, zoom: 11 });
    // lat/lng навмисно не в залежностях: реагуємо лише на зміну міста
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, city]);

  return (
    <div>
      <div className="relative h-72 overflow-hidden rounded-2xl border border-line">
        <div ref={container} className="absolute inset-0" role="application" aria-label="Карта для вибору розташування" />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted">
          {valid(lat, lng)
            ? "Точку обрано. Орендарі побачать лише приблизну зону."
            : "Натисніть на карту, щоб позначити розташування (необов'язково)."}
        </p>
        {valid(lat, lng) && (
          <button type="button" onClick={() => onChange("", "")} className="inline-flex items-center gap-1.5 text-muted underline-offset-4 hover:text-foreground hover:underline">
            <MapPinOff className="size-4" aria-hidden="true" /> Прибрати точку
          </button>
        )}
      </div>
    </div>
  );
}
