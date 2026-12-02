import type { StyleSpecification } from "maplibre-gl";

// Резервний стиль: растрові тайли OpenStreetMap. Для продакшену задайте NEXT_PUBLIC_MAP_STYLE_URL
// (MapTiler, Stadia та ін.): публічний сервер OSM не призначений для великого трафіку.
const osmStyle: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: "© OpenStreetMap",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

export const MAP_STYLE: string | StyleSpecification = process.env.NEXT_PUBLIC_MAP_STYLE_URL || osmStyle;

export const UKRAINE_CENTER: [number, number] = [31.2, 48.7];

// [lng, lat]
export const CITY_COORDS: Record<string, [number, number]> = {
  Київ: [30.5234, 50.4501],
  Львів: [24.0316, 49.8397],
  Харків: [36.2304, 49.9935],
  Одеса: [30.7233, 46.4825],
  Дніпро: [35.0462, 48.4647],
  Запоріжжя: [35.139, 47.8388],
  Вінниця: [28.4682, 49.2328],
  "Івано-Франківськ": [24.7111, 48.9226],
};

export function compactPrice(value: number): string {
  if (value < 1000) return `${value} ₴`;
  const k = value / 1000;
  return `${Number.isInteger(k) ? k : k.toFixed(1)}к ₴`;
}
