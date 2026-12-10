import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(__dirname, '../.env.local');
const OUT_PATH = path.resolve(__dirname, '../src/data/places.json');

const CENTER = { name: '마두역', lat: 37.6520932, lon: 126.7775632 };

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

async function readTourApiKey() {
  if (!existsSync(ENV_PATH)) return null;
  const raw = await readFile(ENV_PATH, 'utf-8');
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (trimmed.startsWith('TOUR_API_KEY=')) {
      const val = trimmed.slice('TOUR_API_KEY='.length).trim().replace(/^["']|["']$/g, '');
      return val || null;
    }
  }
  return null;
}

async function fetchFromTourApi(apiKey) {
  const params = new URLSearchParams({
    serviceKey: apiKey,
    MobileOS: 'ETC',
    MobileApp: 'NabiaPrototype',
    _type: 'json',
    mapX: String(CENTER.lon),
    mapY: String(CENTER.lat),
    radius: '1500',
    numOfRows: '20',
    pageNo: '1',
    arrange: 'E',
  });
  const url = `https://apis.data.go.kr/B551011/KorService1/locationBasedList1?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TourAPI HTTP ${res.status}`);
  const data = await res.json();
  const items = data?.response?.body?.items?.item || [];
  return items.map((item) => {
    const lat = Number(item.mapy);
    const lon = Number(item.mapx);
    const dist = Math.round(Number(item.dist) || haversineMeters(CENTER.lat, CENTER.lon, lat, lon));
    return {
      name: item.title,
      category: '관광지·문화시설',
      distanceMeters: dist,
      walkMinutes: Math.max(1, Math.round(dist / 67)),
      lat,
      lon,
    };
  });
}

async function fetchFromOverpass() {
  const query = `[out:json][timeout:25];
(
  nwr["leisure"="park"]["name"](around:1500,${CENTER.lat},${CENTER.lon});
  nwr["tourism"~"museum|gallery|attraction"]["name"](around:1500,${CENTER.lat},${CENTER.lon});
  nwr["amenity"~"arts_centre|theatre|library"]["name"](around:1500,${CENTER.lat},${CENTER.lon});
);
out center 40;`;

  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  ];

  let data = null;
  let lastErr = null;
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': 'nabia-app-prototype/0.1',
        },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!res.ok) {
        lastErr = new Error(`Overpass (${url}) HTTP ${res.status}`);
        continue;
      }
      data = await res.json();
      break;
    } catch (err) {
      lastErr = err;
    }
  }

  if (!data) {
    throw lastErr || new Error('All Overpass endpoints failed');
  }
  const seen = new Set();
  const results = [];

  for (const el of data.elements || []) {
    const name = el.tags?.name?.trim();
    if (!name || seen.has(name)) continue;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (typeof lat !== 'number' || typeof lon !== 'number') continue;

    seen.add(name);
    const dist = haversineMeters(CENTER.lat, CENTER.lon, lat, lon);
    const category =
      el.tags?.leisure === 'park'
        ? '공원'
        : el.tags?.tourism || el.tags?.amenity || '문화시설';

    results.push({
      name,
      category,
      distanceMeters: dist,
      walkMinutes: Math.max(1, Math.round(dist / 67)),
      lat,
      lon,
    });
  }

  return results.sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 15);
}

async function main() {
  const apiKey = await readTourApiKey();
  const source = apiKey ? 'TourAPI (위치기반 관광정보)' : 'OSM Overpass (공원·문화시설)';
  const places = apiKey ? await fetchFromTourApi(apiKey) : await fetchFromOverpass();

  const out = {
    source,
    fetchedAt: new Date().toISOString(),
    center: CENTER,
    radiusMeters: 1500,
    places,
  };

  await mkdir(path.dirname(OUT_PATH), { recursive: true });
  await writeFile(OUT_PATH, JSON.stringify(out, null, 2) + '\n', 'utf-8');
  console.log(`Saved ${OUT_PATH}: ${places.length} places (${source})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
