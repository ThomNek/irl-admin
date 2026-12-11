import { NextResponse } from 'next/server';

export interface AccountRecord {
  id: string;
  displayName: string;
  username: string;
  email: string;
  phone: string;
  level: number;
  exp: number;
  role: 'user' | 'admin';
  status: 'active' | 'warned' | 'temp_banned' | 'perm_banned' | 'soft_deleted';
  strikes: number;
  banReason?: string;
  bannedUntil?: string;
  createdAt: string;
  auditLogs: {
    id: string;
    action: string;
    reason: string;
    actor: string;
    time: string;
  }[];
}

function getSupabaseEnv() {
  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ''
  ).trim();
  const publishableKey = (process.env.SUPABASE_PUBLISHABLE_KEY || '').trim();
  return { supabaseUrl, serviceKey, publishableKey };
}

export async function GET() {
  const { supabaseUrl, serviceKey, publishableKey } = getSupabaseEnv();

  if (!supabaseUrl) {
    return NextResponse.json(
      {
        source: 'auth_required',
        accounts: [],
        total: 0,
        error: 'Chưa cấu hình SUPABASE_URL trong .env.local.',
      },
      { status: 200 }
    );
  }

  // Ưu tiên 1: Có SUPABASE_SERVICE_ROLE_KEY -> đọc đầy đủ auth.users (Gmail, SĐT, Ban, Role) + public.profiles
  if (serviceKey) {
    try {
      const headers = {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      };
      const [authRes, profRes] = await Promise.all([
        fetch(`${supabaseUrl}/auth/v1/admin/users?per_page=1000`, {
          headers,
          cache: 'no-store',
        }),
        fetch(
          `${supabaseUrl}/rest/v1/profiles?select=id,display_name,username,level,exp,created_at,is_verified`,
          {
            headers,
            cache: 'no-store',
          }
        ),
      ]);

      if (authRes.ok) {
        const authJson = await authRes.json();
        const users: Record<string, unknown>[] = Array.isArray(authJson.users)
          ? authJson.users
          : [];
        const profiles: Record<string, unknown>[] = profRes.ok ? await profRes.json() : [];
        const profMap = new Map<string, Record<string, unknown>>();
        profiles.forEach((p) => profMap.set(String(p.id), p));

        const now = Date.now();
        const accounts: AccountRecord[] = users.map((u) => {
          const id = String(u.id);
          const p = profMap.get(id);
          const appMeta = (u.app_metadata || {}) as Record<string, unknown>;
          const userMeta = (u.user_metadata || {}) as Record<string, unknown>;
          const bannedUntilRaw = u.banned_until ? String(u.banned_until) : undefined;
          const bannedTime = bannedUntilRaw ? new Date(bannedUntilRaw).getTime() : 0;
          const isBanned = Boolean(bannedTime && bannedTime > now);
          const isPermBanned = Boolean(isBanned && bannedTime - now > 365 * 86400000);
          const email = String(u.email || '');

          return {
            id,
            displayName: String(
              p?.display_name ||
                userMeta.display_name ||
                userMeta.full_name ||
                email.split('@')[0] ||
                'Người dùng'
            ),
            username: String(p?.username || email.split('@')[0] || 'user'),
            email: email || 'Chưa có email',
            phone: String(u.phone || userMeta.phone || 'Chưa cập nhật'),
            level: Number(p?.level || 1),
            exp: Number(p?.exp || 0),
            role: appMeta.role === 'admin' ? 'admin' : 'user',
            status: isPermBanned ? 'perm_banned' : isBanned ? 'temp_banned' : 'active',
            strikes: 0,
            bannedUntil:
              isBanned && !isPermBanned && bannedUntilRaw
                ? bannedUntilRaw.slice(0, 10)
                : undefined,
            createdAt: String(u.created_at || p?.created_at || '').slice(0, 10) || '',
            auditLogs: [],
          };
        });

        accounts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        return NextResponse.json({
          source: 'supabase',
          accounts,
          total: accounts.length,
        });
      }
    } catch (err) {
      return NextResponse.json(
        {
          source: 'auth_required',
          accounts: [],
          total: 0,
          error: `Lỗi kết nối Supabase Admin Auth: ${err instanceof Error ? err.message : String(err)}`,
        },
        { status: 200 }
      );
    }
  }

  // Ưu tiên 2: Chưa có service key -> thử đọc trực tiếp bảng public.profiles bằng publishable key
  if (publishableKey) {
    try {
      const profRes = await fetch(
        `${supabaseUrl}/rest/v1/profiles?select=id,display_name,username,level,exp,created_at,is_verified&order=created_at.desc`,
        {
          headers: {
            apikey: publishableKey,
            Authorization: `Bearer ${publishableKey}`,
          },
          cache: 'no-store',
        }
      );

      if (profRes.ok) {
        const profiles: Record<string, unknown>[] = await profRes.json();
        // Lưu ý: khi bật RLS trên public.profiles, anon key sẽ nhận 200 OK kèm mảng rỗng [].
        // Chỉ coi là đọc được thật khi có ít nhất 1 dòng trả về; ngược lại báo rõ cần Secret / Service Role key.
        if (profiles.length > 0) {
          const accounts: AccountRecord[] = profiles.map((p) => {
            const username = String(p.username || 'user');
            return {
              id: String(p.id),
              displayName: String(p.display_name || username),
              username,
              email: 'Cần Secret Key để hiện Gmail',
              phone: 'Chưa cập nhật',
              level: Number(p.level || 1),
              exp: Number(p.exp || 0),
              role: 'user',
              status: 'active',
              strikes: 0,
              createdAt: String(p.created_at || '').slice(0, 10) || '',
              auditLogs: [],
            };
          });

          return NextResponse.json({
            source: 'supabase_profiles',
            accounts,
            total: accounts.length,
            note: 'Đang đọc từ bảng public.profiles. Thêm SUPABASE_SERVICE_ROLE_KEY (Secret key trên Supabase) vào .env.local để hiển thị Gmail, Số điện thoại và khóa tài khoản đồng bộ auth.users.',
          });
        }
      }
    } catch {
      // Sẽ báo thiếu service key bên dưới
    }
  }

  return NextResponse.json({
    source: 'auth_required',
    accounts: [],
    total: 0,
    error:
      'Supabase đang bật RLS nên khóa publishable (anon) bị lọc trả về 0 dòng ở bảng profiles và không đọc được auth.users. Hãy mở Supabase Dashboard → Project Settings → API Keys, copy khóa Secret (sb_secret_... hoặc service_role), dán vào dòng SUPABASE_SERVICE_ROLE_KEY= trong tệp D:\\Project\\Admin\\.env.local rồi khởi động lại Web Admin (npm run dev).',
  });
}

export async function PATCH(request: Request) {
  const { supabaseUrl, serviceKey } = getSupabaseEnv();
  const body = (await request.json().catch(() => ({}))) as {
    ids?: string[];
    action?: 'warn' | 'ban_24h' | 'ban_7d' | 'ban_30d' | 'perm_ban' | 'unban' | 'soft_delete';
  };

  const ids = Array.isArray(body.ids) ? body.ids : [];
  if (ids.length === 0 || !body.action) {
    return NextResponse.json({ error: 'Thiếu danh sách ID hoặc hành động.' }, { status: 400 });
  }

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({
      ok: true,
      synced: false,
      note: 'Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY nên chỉ cập nhật tạm trên giao diện.',
    });
  }

  const durationMap: Record<string, string | null> = {
    ban_24h: '24h',
    ban_7d: '168h',
    ban_30d: '720h',
    perm_ban: '876000h', // ~100 năm
    soft_delete: '720h',
    unban: 'none',
    warn: null,
  };

  const banDuration = durationMap[body.action];
  if (!banDuration) {
    return NextResponse.json({ ok: true, synced: true });
  }

  try {
    await Promise.all(
      ids.map((id) =>
        fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
          method: 'PUT',
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ ban_duration: banDuration }),
        })
      )
    );
    return NextResponse.json({ ok: true, synced: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { supabaseUrl, serviceKey } = getSupabaseEnv();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Thiếu ID tài khoản cần xóa.' }, { status: 400 });
  }

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({
      ok: true,
      synced: false,
      note: 'Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY nên chỉ gỡ tạm trên giao diện.',
    });
  }

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    });
    if (!res.ok) {
      const txt = await res.text();
      return NextResponse.json({ ok: false, error: txt }, { status: res.status });
    }
    return NextResponse.json({ ok: true, synced: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
