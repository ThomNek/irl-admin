import { NextRequest, NextResponse } from 'next/server';

export interface OsmCandidatePoi {
  osmId: string;
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm: number;
  tagsSummary: string;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}

function classifyOsmTags(tags: Record<string, string>): string {
  if (tags.leisure === 'park' || tags.leisure === 'garden') return 'Công viên công cộng';
  if (tags.historic) return 'Di tích lịch sử';
  if (tags.tourism === 'museum' || tags.tourism === 'attraction') return 'Danh thắng & Bảo tàng';
  if (tags.amenity === 'place_of_worship') return 'Di tích lịch sử & Tôn giáo';
  if (tags.leisure === 'sports_centre' || tags.leisure === 'stadium' || tags.leisure === 'pitch') {
    return 'Khu thể thao công cộng';
  }
  if (tags.amenity === 'marketplace') return 'Chợ & Không gian văn hóa';
  if (tags.amenity === 'library' || tags.amenity === 'community_centre') return 'Trung tâm văn hóa';
  return 'Địa điểm công cộng';
}

function buildAddress(tags: Record<string, string>, fallbackDistrict: string): string {
  const parts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:subdistrict'] || tags['addr:ward'],
    tags['addr:district'] || fallbackDistrict,
  ].filter(Boolean);
  return parts.join(', ');
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      lat?: number;
      lng?: number;
      radiusKm?: number;
      district?: string;
    };

    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const radiusKm = Math.min(5, Math.max(1, Number(body.radiusKm || 3)));
    const district = String(body.district || '').trim();

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { error: 'Tọa độ tâm quét (lat, lng) không hợp lệ.' },
        { status: 400 }
      );
    }

    const radiusMeters = Math.round(radiusKm * 1000);
    // Quét các địa điểm công cộng an toàn (công viên, di tích, bảo tàng, tôn giáo, thể thao, chợ) trong bán kính 1-5 km
    const overpassQuery = `
[out:json][timeout:20];
(
  node["name"]["leisure"~"^(park|garden|sports_centre|stadium)$"](around:${radiusMeters},${lat},${lng});
  way["name"]["leisure"~"^(park|garden|sports_centre|stadium)$"](around:${radiusMeters},${lat},${lng});
  node["name"]["historic"](around:${radiusMeters},${lat},${lng});
  way["name"]["historic"](around:${radiusMeters},${lat},${lng});
  node["name"]["tourism"~"^(museum|attraction|viewpoint)$"](around:${radiusMeters},${lat},${lng});
  way["name"]["tourism"~"^(museum|attraction|viewpoint)$"](around:${radiusMeters},${lat},${lng});
  node["name"]["amenity"~"^(place_of_worship|library|community_centre|marketplace)$"](around:${radiusMeters},${lat},${lng});
  way["name"]["amenity"~"^(place_of_worship|library|community_centre|marketplace)$"](around:${radiusMeters},${lat},${lng});
);
out center 80;
`;

    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': 'InRealLife-Admin-LocationScanner/1.0',
      },
      body: `data=${encodeURIComponent(overpassQuery)}`,
      cache: 'no-store',
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Overpass API trả về HTTP ${res.status}. Vui lòng thử lại sau vài giây.` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      elements?: {
        type: string;
        id: number;
        lat?: number;
        lon?: number;
        center?: { lat: number; lon: number };
        tags?: Record<string, string>;
      }[];
    };

    const seenNames = new Set<string>();
    const candidates: OsmCandidatePoi[] = [];

    for (const el of data.elements || []) {
      const tags = el.tags || {};
      const name = (tags['name:vi'] || tags.name || '').trim();
      if (!name || name.length < 3) continue;

      const elLat = el.lat ?? el.center?.lat;
      const elLng = el.lon ?? el.center?.lon;
      if (elLat == null || elLng == null) continue;

      const dedupKey = name.toLowerCase();
      if (seenNames.has(dedupKey)) continue;
      seenNames.add(dedupKey);

      const category = classifyOsmTags(tags);
      const address = buildAddress(tags, district);
      const distanceKm = haversineKm(lat, lng, elLat, elLng);

      candidates.push({
        osmId: `OSM_${el.type.toUpperCase()}_${el.id}`,
        name,
        category,
        address: address || (district ? `Khu vực ${district}` : 'Địa điểm công cộng OSM'),
        lat: Math.round(elLat * 1000000) / 1000000,
        lng: Math.round(elLng * 1000000) / 1000000,
        distanceKm,
        tagsSummary: [tags.leisure, tags.historic, tags.tourism, tags.amenity]
          .filter(Boolean)
          .join(' · '),
      });
    }

    candidates.sort((a, b) => a.distanceKm - b.distanceKm);

    return NextResponse.json({
      count: candidates.length,
      radiusKm,
      center: { lat, lng },
      pois: candidates.slice(0, 60),
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Không thể quét OpenStreetMap: ${err instanceof Error ? err.message : String(err)}` },
      { status: 502 }
    );
  }
}
