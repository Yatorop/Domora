"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Map as MlMap, Marker } from "maplibre-gl";
import { Home, X } from "lucide-react";
import { storageUrl } from "@/lib/data/properties";
import { CITY_COORDS, compactPrice, MAP_STYLE, UKRAINE_CENTER } from "@/lib/map/config";
import { parseFilters, toRpcParams } from "@/lib/search/filters";
import { createClient } from "@/lib/supabase/client";
import { formatPrice } from "@/lib/utils";

type Point = {
  id: string;
  title: string;
  price: number;
  rooms: number;
  area: number;
  city: string;
  district: string | null;
  cover: string | null;
  lat: number;
  lng: number;
};
type Row = {
  id: string;
  title: string;
  city: string;
  district: string | null;
  price_uah: number;
  rooms: number;
  area_total: number | string;
  cover_path: string | null;
  lat: number | null;
  lng: number | null;
};
type MapLib = typeof import("maplibre-gl");

const CELL = 64; // px, розмір комірки кластеризації
const LIMIT = 100; // максимум, який повертає search_properties

const toFilters = (query: string) => parseFilters(Object.fromEntries(new URLSearchParams(query)));

/** query: поточні фільтри з URL. Оголошення завантажуються лише для видимої області (bbox). */
export function CatalogMap({ query }: { query: string }) {
  const [initialQuery] = useState(query);
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const libRef = useRef<MapLib | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const pointsRef = useRef<Point[]>([]);
  const reqRef = useRef(0);
  const [selected, setSelected] = useState<Point | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  // Групує близькі точки в кластери (за відстанню в пікселях) і перебудовує маркери
  const render = useCallback(() => {
    const map = mapRef.current;
    const ml = libRef.current;
    if (!map || !ml) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const cells = new Map<string, Point[]>();
    pointsRef.current.forEach((p) => {
      const { x, y } = map.project([p.lng, p.lat]);
      const key = `${Math.floor(x / CELL)}:${Math.floor(y / CELL)}`;
      const list = cells.get(key);
      if (list) list.push(p);
      else cells.set(key, [p]);
    });

    cells.forEach((group) => {
      const el = document.createElement("button");
      el.type = "button";
      let lng: number;
      let lat: number;
      if (group.length > 1) {
        lng = group.reduce((s, p) => s + p.lng, 0) / group.length;
        lat = group.reduce((s, p) => s + p.lat, 0) / group.length;
        el.className = "flex size-10 items-center justify-center rounded-full bg-accent text-sm font-medium text-white shadow-soft ring-4 ring-accent/20 cursor-pointer";
        el.textContent = String(group.length);
        el.setAttribute("aria-label", `${group.length} оголошень, наблизити`);
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          map.easeTo({ center: [lng, lat], zoom: Math.min(map.getZoom() + 2, 18) });
        });
      } else {
        const p = group[0];
        lng = p.lng;
        lat = p.lat;
        el.className = "rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold shadow-soft hover:bg-accent hover:text-white cursor-pointer";
        el.textContent = compactPrice(p.price);
        el.setAttribute("aria-label", `${p.title}, ${formatPrice(p.price)}`);
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          setSelected(p);
        });
      }
      markersRef.current.push(new ml.Marker({ element: el }).setLngLat([lng, lat]).addTo(map));
    });
  }, []);

  const load = useCallback(async () => {
    const map = mapRef.current;
    if (!map) return;
    const b = map.getBounds();
    const params = {
      ...toRpcParams({ ...toFilters(query), page: 1, sort: "newest" }),
      p_limit: LIMIT,
      p_offset: 0,
      p_bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()],
    };
    const id = ++reqRef.current;
    setLoading(true);
    setFailed(false);
    const { data, error } = await createClient().rpc("search_properties", params);
    if (id !== reqRef.current) return; // застарілий запит
    setLoading(false);
    if (error) {
      console.error("[map] search_properties failed:", error.message);
      setFailed(true);
      return;
    }
    pointsRef.current = ((data ?? []) as Row[])
      .filter((r) => r.lat != null && r.lng != null)
      .map((r) => ({
        id: r.id,
        title: r.title,
        price: r.price_uah,
        rooms: r.rooms,
        area: Number(r.area_total),
        city: r.city,
        district: r.district,
        cover: storageUrl(r.cover_path),
        lat: r.lat as number,
        lng: r.lng as number,
      }));
    setCount(pointsRef.current.length);
    render();
  }, [query, render]);

  // Актуальний load для обробників карти (карта створюється один раз)
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
    if (mapRef.current?.loaded()) void load();
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      const ml = await import("maplibre-gl");
      if (cancelled || !container.current) return;
      libRef.current = ml;
      const f = toFilters(initialQuery);
      const city = f.city ? CITY_COORDS[f.city] : undefined;
      const map = new ml.Map({
        container: container.current,
        style: MAP_STYLE,
        center: city ?? UKRAINE_CENTER,
        zoom: city ? 11 : 5.5,
        attributionControl: { compact: true },
      });
      mapRef.current = map;
      map.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
      map.on("load", () => void loadRef.current());
      map.on("moveend", () => {
        render();
        clearTimeout(timer);
        timer = setTimeout(() => void loadRef.current(), 300);
      });
      map.on("click", () => setSelected(null));
    })();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [initialQuery, render]);

  return (
    <div className="relative h-[calc(100dvh-15rem)] min-h-[28rem] overflow-hidden rounded-3xl border border-line">
      <div ref={container} className="absolute inset-0" role="application" aria-label="Карта оголошень" />

      <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-surface/90 px-4 py-2 text-sm shadow-soft backdrop-blur">
        {failed
          ? "Не вдалося завантажити оголошення"
          : loading
            ? "Шукаємо…"
            : count === null
              ? "Завантаження карти…"
              : count === 0
                ? "У цій області оголошень немає"
                : count >= LIMIT
                  ? `Показано ${LIMIT}. Наблизьте карту, щоб побачити більше`
                  : `На карті: ${count}`}
      </div>

      {selected && (
        <div className="absolute inset-x-4 bottom-4 sm:right-auto sm:w-80">
          <div className="relative flex gap-3 rounded-2xl border border-line bg-surface p-3 shadow-soft">
            <Link href={`/property/${selected.id}`} className="flex min-w-0 flex-1 gap-3">
              <span className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-accent-soft">
                {selected.cover ? (
                  <Image src={selected.cover} alt="" fill sizes="80px" className="object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center text-accent/40">
                    <Home className="size-6" aria-hidden="true" />
                  </span>
                )}
              </span>
              <span className="min-w-0">
                <span className="block font-serif text-xl">{formatPrice(selected.price)}</span>
                <span className="block truncate text-sm font-medium">{selected.title}</span>
                <span className="block truncate text-xs text-muted">
                  {selected.rooms} кім. · {selected.area} м² · {[selected.district, selected.city].filter(Boolean).join(", ")}
                </span>
              </span>
            </Link>
            <button type="button" onClick={() => setSelected(null)} aria-label="Закрити" className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-full hover:bg-foreground/5">
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
