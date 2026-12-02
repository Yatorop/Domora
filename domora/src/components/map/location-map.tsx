"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { MAP_STYLE } from "@/lib/map/config";

const RADIUS_M = 350;

function circle(lng: number, lat: number, meters: number, steps = 64) {
  const dLat = meters / 111_320;
  const dLng = meters / (111_320 * Math.cos((lat * Math.PI) / 180));
  const ring: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const a = (2 * Math.PI * i) / steps;
    ring.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  ring.push(ring[0]);
  return { type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [ring] } };
}

/** Приблизна зона замість точної адреси */
export function LocationMap({ lat, lng }: { lat: number; lng: number }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    (async () => {
      const ml = (await import("maplibre-gl")).default;
      if (cancelled || !container.current) return;
      const map = new ml.Map({
        container: container.current,
        style: MAP_STYLE,
        center: [lng, lat],
        zoom: 14,
        scrollZoom: false,
        attributionControl: { compact: true },
      });
      map.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
      map.on("load", () => {
        map.addSource("area", { type: "geojson", data: circle(lng, lat, RADIUS_M) });
        map.addLayer({ id: "area-fill", type: "fill", source: "area", paint: { "fill-color": "#0b5d47", "fill-opacity": 0.18 } });
        map.addLayer({ id: "area-line", type: "line", source: "area", paint: { "line-color": "#0b5d47", "line-width": 2 } });
      });
      cleanup = () => map.remove();
    })();
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [lat, lng]);

  return (
    <div>
      <div className="relative h-72 overflow-hidden rounded-3xl border border-line md:h-96">
        <div ref={container} className="absolute inset-0" role="img" aria-label="Приблизне розташування на карті" />
      </div>
      <p className="mt-3 text-sm text-muted">Показано приблизну зону. Точну адресу власник повідомить у розмові.</p>
    </div>
  );
}
