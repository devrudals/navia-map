import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '../src/data/route.json');

// 출발: 마두역 (공개 기준점) / 도착: 고양아람누리
const ORIGIN = { name: '마두역', lat: 37.6520932, lon: 126.7775632 };
const DEST = { name: '고양아람누리', lat: 37.6618236, lon: 126.7746229 };

function decodePolyline6(encoded) {
  const coords = [];
  let index = 0;
  let lat = 0;
  let lon = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lon += result & 1 ? ~(result >> 1) : result >> 1;

    coords.push([Number((lon / 1e6).toFixed(6)), Number((lat / 1e6).toFixed(6))]);
  }
  return coords;
}

async function main() {
  const res = await fetch('https://valhalla1.openstreetmap.de/route', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'nabia-app-prototype/0.1',
    },
    body: JSON.stringify({
      locations: [
        { lat: ORIGIN.lat, lon: ORIGIN.lon },
        { lat: DEST.lat, lon: DEST.lon },
      ],
      costing: 'pedestrian',
      directions_options: {
        language: 'ko-KR',
        units: 'kilometers',
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Valhalla HTTP ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  const leg = data.trip.legs[0];
  const coordinates = decodePolyline6(leg.shape);

  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  for (const [lon, lat] of coordinates) {
    if (lon < minLon) minLon = lon;
    if (lat < minLat) minLat = lat;
    if (lon > maxLon) maxLon = lon;
    if (lat > maxLat) maxLat = lat;
  }

  const maneuvers = (leg.maneuvers || []).map((m) => ({
    instruction: m.instruction,
    streetNames: m.street_names || [],
    lengthMeters: Math.round((m.length || 0) * 1000),
    timeSeconds: Math.round(m.time || 0),
    beginIndex: m.begin_shape_index ?? 0,
    coord: coordinates[m.begin_shape_index ?? 0] ?? coordinates[0],
  }));

  const n = coordinates.length;
  const stepIndices = [
    0,
    Math.floor(n * 0.33),
    Math.floor(n * 0.66),
    Math.max(0, n - 2),
  ];
  const stepPoints = stepIndices.map((idx) => coordinates[idx]);

  const distanceMeters = Math.round((data.trip.summary.length || 0) * 1000);
  const durationMinutes = Math.max(1, Math.round((data.trip.summary.time || 0) / 60));

  const out = {
    source: 'Valhalla (FOSSGIS public server, OSM pedestrian)',
    fetchedAt: new Date().toISOString(),
    origin: ORIGIN,
    destination: DEST,
    distanceMeters,
    durationMinutes,
    bounds: [minLon, minLat, maxLon, maxLat],
    stepPoints,
    coordinates,
    maneuvers,
  };

  await mkdir(path.dirname(OUT_PATH), { recursive: true });
  await writeFile(OUT_PATH, JSON.stringify(out, null, 2) + '\n', 'utf-8');
  console.log(`Saved ${OUT_PATH}: ${distanceMeters}m, ${durationMinutes}min, ${coordinates.length} pts, ${maneuvers.length} maneuvers`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
