import { NextResponse } from 'next/server';

export interface AdminStatsResponse {
  users: {
    source: 'supabase' | 'supabase_profiles' | 'auth_required';
    total: number | null;
    locked: number;
    newToday: number;
    new7d: number;
    new30d: number;
  };
  activities: {
    source: 'supabase' | 'unavailable';
    total: number | null;
    openCount: number;
  };
  items: {
    source: 'supabase' | 'unavailable';
    total: number;
    common: number;
    rare: number;
    epic: number;
    legendary: number;
  };
}

export async function GET() {
  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ''
  ).trim();
  const publishableKey = (process.env.SUPABASE_PUBLISHABLE_KEY || '').trim();
  const readKey = serviceKey || publishableKey;

  const result: AdminStatsResponse = {
    users: {
      source: 'auth_required',
      total: null,
      locked: 0,
      newToday: 0,
      new7d: 0,
      new30d: 0,
    },
    activities: {
      source: 'unavailable',
      total: null,
      openCount: 0,
    },
    items: {
      source: 'unavailable',
      total: 0,
      common: 0,
      rare: 0,
      epic: 0,
      legendary: 0,
    },
  };

  if (!supabaseUrl || !readKey) {
    return NextResponse.json(result);
  }

  const now = Date.now();
  const ms1d = 86400000;
  const ms7d = 7 * ms1d;
  const ms30d = 30 * ms1d;

  const restHeaders = {
    apikey: readKey,
    Authorization: `Bearer ${readKey}`,
  };

  await Promise.all([
    // 1. Đọc người dùng thực tế từ auth.users (nếu có serviceKey) hoặc public.profiles
    (async () => {
      if (serviceKey) {
        try {
          const authRes = await fetch(`${supabaseUrl}/auth/v1/admin/users?per_page=1000`, {
            headers: {
              apikey: serviceKey,
              Authorization: `Bearer ${serviceKey}`,
            },
            cache: 'no-store',
          });
          if (authRes.ok) {
            const authJson = await authRes.json();
            const users: Record<string, unknown>[] = Array.isArray(authJson.users)
              ? authJson.users
              : [];
            let locked = 0;
            let newToday = 0;
            let new7d = 0;
            let new30d = 0;

            for (const u of users) {
              const bannedUntil = u.banned_until ? new Date(String(u.banned_until)).getTime() : 0;
              if (bannedUntil > now) locked += 1;
              const createdMs = u.created_at ? new Date(String(u.created_at)).getTime() : 0;
              if (createdMs) {
                const age = now - createdMs;
                if (age <= ms1d) newToday += 1;
                if (age <= ms7d) new7d += 1;
                if (age <= ms30d) new30d += 1;
              }
            }

            result.users = {
              source: 'supabase',
              total: users.length,
              locked,
              newToday,
              new7d,
              new30d,
            };
            return;
          }
        } catch {
          // Tiếp tục thử bảng profiles
        }
      }

      try {
        const profRes = await fetch(`${supabaseUrl}/rest/v1/profiles?select=id,created_at`, {
          headers: restHeaders,
          cache: 'no-store',
        });
        if (profRes.ok) {
          const profiles: Record<string, unknown>[] = await profRes.json();
          // Chỉ ghi nhận nếu có serviceKey hoặc RLS trả về dữ liệu thật (> 0 dòng)
          if (serviceKey || profiles.length > 0) {
            let newToday = 0;
            let new7d = 0;
            let new30d = 0;

            for (const p of profiles) {
              const createdMs = p.created_at ? new Date(String(p.created_at)).getTime() : 0;
              if (createdMs) {
                const age = now - createdMs;
                if (age <= ms1d) newToday += 1;
                if (age <= ms7d) new7d += 1;
                if (age <= ms30d) new30d += 1;
              }
            }

            result.users = {
              source: 'supabase_profiles',
              total: profiles.length,
              locked: 0,
              newToday,
              new7d,
              new30d,
            };
          }
        }
      } catch {
        // Giữ nguyên auth_required
      }
    })(),

    // 2. Đọc tổng hoạt động thực tế
    (async () => {
      try {
        const actRes = await fetch(`${supabaseUrl}/rest/v1/activities?select=id,status`, {
          headers: restHeaders,
          cache: 'no-store',
        });
        if (actRes.ok) {
          const rows: { id: string; status: string }[] = await actRes.json();
          result.activities = {
            source: 'supabase',
            total: rows.length,
            openCount: rows.filter((r) => r.status === 'open' || r.status === 'ongoing').length,
          };
        }
      } catch {
        // Bỏ qua nếu chưa truy cập được
      }
    })(),

    // 3. Đọc vật phẩm thực tế
    (async () => {
      try {
        const itemRes = await fetch(`${supabaseUrl}/rest/v1/items?select=id,rarity,is_active`, {
          headers: restHeaders,
          cache: 'no-store',
        });
        if (itemRes.ok) {
          const rows: { id: string; rarity: string; is_active?: boolean }[] = await itemRes.json();
          result.items = {
            source: 'supabase',
            total: rows.length,
            common: rows.filter((i) => i.rarity === 'common').length,
            rare: rows.filter((i) => i.rarity === 'rare').length,
            epic: rows.filter((i) => i.rarity === 'epic').length,
            legendary: rows.filter((i) => i.rarity === 'legendary').length,
          };
        }
      } catch {
        // Bỏ qua
      }
    })(),
  ]);

  return NextResponse.json(result);
}
