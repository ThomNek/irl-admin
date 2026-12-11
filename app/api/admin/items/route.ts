import { NextRequest, NextResponse } from 'next/server';

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  '';
const STORAGE_ITEMS_BASE = SUPABASE_URL
  ? `${SUPABASE_URL}/storage/v1/object/public/game-assets/items`
  : '';

function buildDefaultItemImageUrl(id: string): string {
  const cleanId = id.trim();
  if (!STORAGE_ITEMS_BASE || !cleanId) return '';
  return `${STORAGE_ITEMS_BASE}/${encodeURIComponent(cleanId)}.png`;
}

function getHeaders(extra?: Record<string, string>) {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export async function GET() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return NextResponse.json(
      { error: 'Thiếu SUPABASE_URL hoặc SUPABASE_PUBLISHABLE_KEY trong .env.local' },
      { status: 500 }
    );
  }

  try {
    const [itemsRes, regionsRes] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/items?select=*&order=created_at.desc,id.asc`, {
        headers: getHeaders(),
        cache: 'no-store',
      }),
      fetch(`${SUPABASE_URL}/rest/v1/regions?select=id,name,province_code`, {
        headers: getHeaders(),
        cache: 'no-store',
      }),
    ]);

    if (!itemsRes.ok) {
      const txt = await itemsRes.text();
      return NextResponse.json(
        { error: `Supabase items trả về HTTP ${itemsRes.status}: ${txt}` },
        { status: itemsRes.status }
      );
    }

    const rawItems = (await itemsRes.json()) as Record<string, unknown>[];
    const rawRegions = regionsRes.ok
      ? ((await regionsRes.json()) as { id: string; name: string; province_code?: string }[])
      : [];

    const regionMap = new Map<string, string>();
    rawRegions.forEach((r) => regionMap.set(r.id, r.name));

    const items = rawItems.map((row) => {
      const id = String(row.id || '');
      const regionId = String(row.region_id || 'GLOBAL');
      const rawUrl = row.image_url ? String(row.image_url).trim() : '';
      return {
        id,
        name: String(row.name || ''),
        regionId,
        regionName: regionMap.get(regionId) || regionId,
        district: String(row.district || 'Mọi địa điểm'),
        rarity: String(row.rarity || 'common') as 'common' | 'rare' | 'epic' | 'legendary',
        category: String(row.category || 'heritage'),
        historicalLore: String(row.historical_lore || ''),
        suggestedLat: row.suggested_lat != null ? Number(row.suggested_lat) : null,
        suggestedLng: row.suggested_lng != null ? Number(row.suggested_lng) : null,
        gamePerk: String(row.game_perk || ''),
        model3dFile: String(row.model_3d_file || ''),
        // Quy ước tự động: ưu tiên image_url trong DB nếu có, nếu trống tự ghép .../game-assets/items/<ID>.png
        imageUrl: rawUrl || buildDefaultItemImageUrl(id),
        isActive: row.is_active !== false,
      };
    });

    return NextResponse.json({
      source: 'supabase',
      storageItemsBaseUrl: STORAGE_ITEMS_BASE,
      regions: rawRegions,
      items,
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Không thể kết nối Supabase: ${err instanceof Error ? err.message : String(err)}` },
      { status: 502 }
    );
  }
}

const RARITY_ID_CODE: Record<string, string> = {
  common: 'TH',
  rare: 'HI',
  epic: 'ST',
  legendary: 'HT',
};

function getRegionShortCode(regionId: string): string {
  const upper = (regionId || 'GLOBAL').trim().toUpperCase();
  if (upper === 'BINH_DUONG') return 'BD';
  if (upper === 'DONG_NAI') return 'DNAI';
  if (upper === 'HCM') return 'HCM';
  return upper.replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'KV';
}

function generateNextItemId(regionId: string, rarity: string, existingIds: string[]): string {
  const rarityCode = RARITY_ID_CODE[rarity.toLowerCase()] || 'TH';
  const isUniversal = (regionId || 'GLOBAL').trim().toUpperCase() === 'GLOBAL';
  const prefix = isUniversal
    ? `UNI_${rarityCode}_`
    : `VP_${getRegionShortCode(regionId)}_${rarityCode}_`;

  let maxNum = 0;
  const rx = new RegExp(`^${prefix}(\\d+)$`, 'i');
  for (const id of existingIds) {
    const m = id.trim().match(rx);
    if (m) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(2, '0')}`;
}

export async function POST(req: NextRequest) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return NextResponse.json({ error: 'Thiếu cấu hình Supabase.' }, { status: 500 });
  }

  try {
    const body = await req.json();
    const list = Array.isArray(body.items) ? body.items : [body];

    // Đọc danh sách ID hiện có trên Supabase để luôn tự sinh ID chuẩn không bao giờ trùng
    const existingRes = await fetch(`${SUPABASE_URL}/rest/v1/items?select=id`, {
      headers: getHeaders(),
      cache: 'no-store',
    });
    const existingIds: string[] = existingRes.ok
      ? ((await existingRes.json()) as { id?: string }[])
          .map((r) => String(r.id || ''))
          .filter(Boolean)
      : [];

    const payload = list.map((it: Record<string, unknown>) => {
      const regionId = String(it.regionId || 'GLOBAL');
      const rarity = String(it.rarity || 'common');
      const providedId = typeof it.id === 'string' ? it.id.trim() : '';
      const finalId =
        providedId && !existingIds.includes(providedId)
          ? providedId
          : generateNextItemId(regionId, rarity, existingIds);
      existingIds.push(finalId);

      return {
        id: finalId,
        name: String(it.name),
        region_id: regionId,
        district: String(it.district || (regionId === 'GLOBAL' ? 'Mọi địa điểm' : 'Trung tâm')),
        rarity,
        category: String(it.category || (regionId === 'GLOBAL' ? 'universal' : 'heritage')),
        historical_lore: String(it.historicalLore || ''),
        suggested_lat:
          it.suggestedLat != null && Number.isFinite(Number(it.suggestedLat))
            ? Number(it.suggestedLat)
            : null,
        suggested_lng:
          it.suggestedLng != null && Number.isFinite(Number(it.suggestedLng))
            ? Number(it.suggestedLng)
            : null,
        game_perk: String(it.gamePerk || ''),
        model_3d_file: String(it.model3dFile || ''),
        image_url: it.imageUrl ? String(it.imageUrl).trim() : '',
        is_active: it.isActive !== false,
      };
    });

    const res = await fetch(`${SUPABASE_URL}/rest/v1/items`, {
      method: 'POST',
      headers: getHeaders({ Prefer: 'resolution=merge-duplicates,return=representation' }),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { synced: false, error: errText },
        { status: res.status }
      );
    }

    const saved = await res.json();
    return NextResponse.json({ synced: true, data: saved });
  } catch (err) {
    return NextResponse.json(
      { synced: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return NextResponse.json({ error: 'Thiếu cấu hình Supabase.' }, { status: 500 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'Thiếu id vật phẩm.' }, { status: 400 });
    }

    const patch: Record<string, unknown> = {};
    if (body.name !== undefined) patch.name = body.name;
    if (body.regionId !== undefined) patch.region_id = body.regionId;
    if (body.district !== undefined) patch.district = body.district;
    if (body.rarity !== undefined) patch.rarity = body.rarity;
    if (body.category !== undefined) patch.category = body.category;
    if (body.historicalLore !== undefined) patch.historical_lore = body.historicalLore;
    if (body.gamePerk !== undefined) patch.game_perk = body.gamePerk;
    if (body.model3dFile !== undefined) patch.model_3d_file = body.model3dFile;
    if (body.imageUrl !== undefined) patch.image_url = String(body.imageUrl || '').trim();
    if (body.isActive !== undefined) patch.is_active = Boolean(body.isActive);
    if (body.suggestedLat !== undefined) {
      patch.suggested_lat = body.suggestedLat != null && Number.isFinite(Number(body.suggestedLat)) ? Number(body.suggestedLat) : null;
    }
    if (body.suggestedLng !== undefined) {
      patch.suggested_lng = body.suggestedLng != null && Number.isFinite(Number(body.suggestedLng)) ? Number(body.suggestedLng) : null;
    }

    const res = await fetch(`${SUPABASE_URL}/rest/v1/items?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getHeaders({ Prefer: 'return=representation' }),
      body: JSON.stringify(patch),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json({ synced: false, error: errText }, { status: res.status });
    }

    return NextResponse.json({ synced: true });
  } catch (err) {
    return NextResponse.json(
      { synced: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return NextResponse.json({ error: 'Thiếu cấu hình Supabase.' }, { status: 500 });
  }

  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Thiếu id vật phẩm.' }, { status: 400 });
    }

    const res = await fetch(`${SUPABASE_URL}/rest/v1/items?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json({ synced: false, error: errText }, { status: res.status });
    }

    return NextResponse.json({ synced: true });
  } catch (err) {
    return NextResponse.json(
      { synced: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
