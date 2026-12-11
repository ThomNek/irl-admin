import { NextRequest, NextResponse } from 'next/server';

export type ActivityGroupType = 'treasure_hunt' | 'coffee' | 'sport' | 'walking' | 'board_game' | 'other';

export interface ActivityCategoryRecord {
  id: string;
  name: string;
  icon: string;
  groupType: ActivityGroupType;
  defaultMaxMembers: number;
  defaultTitleTemplate: string;
  defaultLocationHint: string;
  isActive: boolean;
  sortOrder: number;
}

export interface UserActivityRecord {
  id: string;
  shortId?: string;
  title: string;
  categoryId: string;
  hostName: string;
  hostUsername: string;
  locationName: string;
  startsAt: string;
  currentMembers: number;
  maxMembers: number;
  targetGender: 'all' | 'female_only' | 'male_only';
  joinPolicy: 'everyone' | 'friends_only';
  status: 'open' | 'full' | 'ongoing' | 'reported' | 'cancelled' | 'completed';
  reportReason?: string;
  cancelReason?: string;
  members: { name: string; role: 'host' | 'member'; checkedIn: boolean }[];
  auditLogs: { id: string; action: string; reason: string; actor: string; time: string }[];
}

const DEFAULT_CATEGORIES: ActivityCategoryRecord[] = [
  {
    id: 'treasure_hunt',
    name: 'Săn kho báu',
    icon: '🎁',
    groupType: 'treasure_hunt',
    defaultMaxMembers: 4,
    defaultTitleTemplate: 'Săn kho báu ngoài đời thực',
    defaultLocationHint: 'Công viên Tao Đàn, Quận 1, TP.HCM',
    isActive: true,
    sortOrder: 10,
  },
  {
    id: 'coffee',
    name: 'Cà phê',
    icon: '☕',
    groupType: 'coffee',
    defaultMaxMembers: 6,
    defaultTitleTemplate: 'Cà phê gặp gỡ cuối tuần',
    defaultLocationHint: 'Quán cà phê khu vực trung tâm',
    isActive: true,
    sortOrder: 20,
  },
  {
    id: 'badminton',
    name: 'Cầu lông',
    icon: '🏸',
    groupType: 'sport',
    defaultMaxMembers: 4,
    defaultTitleTemplate: 'Giao lưu Cầu lông phong trào',
    defaultLocationHint: 'Sân cầu lông Tao Đàn, Quận 1',
    isActive: true,
    sortOrder: 30,
  },
  {
    id: 'football',
    name: 'Đá bóng',
    icon: '⚽',
    groupType: 'sport',
    defaultMaxMembers: 10,
    defaultTitleTemplate: 'Giao lưu Đá bóng sân 5',
    defaultLocationHint: 'Sân bóng đá mini gần bạn',
    isActive: true,
    sortOrder: 40,
  },
  {
    id: 'swimming',
    name: 'Bơi lội',
    icon: '🏊',
    groupType: 'sport',
    defaultMaxMembers: 4,
    defaultTitleTemplate: 'Bơi lội rèn luyện sức khỏe',
    defaultLocationHint: 'Hồ bơi công cộng khu vực',
    isActive: true,
    sortOrder: 50,
  },
  {
    id: 'walking',
    name: 'Đi bộ',
    icon: '🚶',
    groupType: 'walking',
    defaultMaxMembers: 6,
    defaultTitleTemplate: 'Đi bộ dạo phố & kết bạn',
    defaultLocationHint: 'Phố đi bộ / Công viên công cộng',
    isActive: true,
    sortOrder: 60,
  },
];

const DEMO_ACTIVITIES: UserActivityRecord[] = [
  {
    id: 'ACT-901',
    title: 'Săn Rương Cổ Thụ Bưu Điện Q.1',
    categoryId: 'treasure_hunt',
    hostName: 'Trần Kim Ngân',
    hostUsername: 'kim_ngan',
    locationName: 'Bưu điện Trung tâm, Quận 1, TP.HCM',
    startsAt: '01/12/2026 18:00',
    currentMembers: 4,
    maxMembers: 4,
    targetGender: 'all',
    joinPolicy: 'everyone',
    status: 'ongoing',
    members: [
      { name: 'Trần Kim Ngân', role: 'host', checkedIn: true },
      { name: 'Lê Phương Thảo', role: 'member', checkedIn: true },
      { name: 'Võ Khánh Huyền', role: 'member', checkedIn: true },
      { name: 'Đỗ Gia Bảo', role: 'member', checkedIn: true },
    ],
    auditLogs: [],
  },
  {
    id: 'ACT-902',
    title: 'Giao lưu Cầu lông tối thứ 3',
    categoryId: 'badminton',
    hostName: 'Võ Khánh Huyền',
    hostUsername: 'khanh_huyen',
    locationName: 'Sân cầu lông Tao Đàn, Quận 1, TP.HCM',
    startsAt: '01/12/2026 19:30',
    currentMembers: 3,
    maxMembers: 4,
    targetGender: 'all',
    joinPolicy: 'everyone',
    status: 'open',
    members: [
      { name: 'Võ Khánh Huyền', role: 'host', checkedIn: false },
      { name: 'Bùi Thảo Vy', role: 'member', checkedIn: false },
      { name: 'Lý Ngọc Hân', role: 'member', checkedIn: false },
    ],
    auditLogs: [],
  },
  {
    id: 'ACT-903',
    title: 'Đá bóng sân 5 giao hữu Thủ Dầu Một',
    categoryId: 'football',
    hostName: 'Đặng Quốc Huy',
    hostUsername: 'quochuy_run',
    locationName: 'Sân bóng đá Thành Phố Mới, Bình Dương',
    startsAt: '01/12/2026 17:30',
    currentMembers: 10,
    maxMembers: 10,
    targetGender: 'male_only',
    joinPolicy: 'everyone',
    status: 'full',
    members: [
      { name: 'Đặng Quốc Huy', role: 'host', checkedIn: true },
      { name: 'Đỗ Gia Bảo', role: 'member', checkedIn: true },
      { name: 'Phạm Đức Anh', role: 'member', checkedIn: false },
    ],
    auditLogs: [],
  },
  {
    id: 'ACT-904',
    title: 'Cà phê giải đố cuối tuần',
    categoryId: 'coffee',
    hostName: 'Lê Phương Thảo',
    hostUsername: 'phuong_thao',
    locationName: 'Highlands Hồ Con Rùa, Quận 3, TP.HCM',
    startsAt: '01/12/2026 16:00',
    currentMembers: 5,
    maxMembers: 6,
    targetGender: 'female_only',
    joinPolicy: 'friends_only',
    status: 'ongoing',
    members: [
      { name: 'Lê Phương Thảo', role: 'host', checkedIn: true },
      { name: 'Trần Kim Ngân', role: 'member', checkedIn: true },
      { name: 'Bùi Thảo Vy', role: 'member', checkedIn: true },
    ],
    auditLogs: [],
  },
  {
    id: 'ACT-905',
    title: 'Bơi lội rèn luyện buổi sáng',
    categoryId: 'swimming',
    hostName: 'Bùi Thảo Vy',
    hostUsername: 'thaovy_hcm',
    locationName: 'Hồ bơi Lam Sơn, Quận 5, TP.HCM',
    startsAt: '02/12/2026 06:30',
    currentMembers: 2,
    maxMembers: 4,
    targetGender: 'all',
    joinPolicy: 'everyone',
    status: 'open',
    members: [
      { name: 'Bùi Thảo Vy', role: 'host', checkedIn: false },
      { name: 'Lý Ngọc Hân', role: 'member', checkedIn: false },
    ],
    auditLogs: [],
  },
  {
    id: 'ACT-906',
    title: 'Săn kho báu Bến Bạch Đằng (Đêm)',
    categoryId: 'treasure_hunt',
    hostName: 'Phạm Đức Anh',
    hostUsername: 'duc_anh',
    locationName: 'Công viên Bến Bạch Đằng, Quận 1, TP.HCM',
    startsAt: '01/12/2026 20:00',
    currentMembers: 3,
    maxMembers: 4,
    targetGender: 'all',
    joinPolicy: 'everyone',
    status: 'reported',
    reportReason: 'Thành viên báo cáo Host không có mặt đúng giờ hẹn (No-show) và thu phụ phí sai quy định.',
    members: [
      { name: 'Phạm Đức Anh', role: 'host', checkedIn: false },
      { name: 'Đỗ Gia Bảo', role: 'member', checkedIn: true },
      { name: 'Lý Ngọc Hân', role: 'member', checkedIn: true },
    ],
    auditLogs: [
      {
        id: 'alog-1',
        action: 'Nhận báo cáo vi phạm',
        reason: '2 thành viên gửi khiếu nại Host bùng hẹn tại điểm check-in.',
        actor: 'Hệ thống An toàn',
        time: '01/12/2026 14:40',
      },
    ],
  },
  {
    id: 'ACT-907',
    title: 'Đi bộ 5km Phố đi bộ Nguyễn Huệ',
    categoryId: 'walking',
    hostName: 'Lý Ngọc Hân',
    hostUsername: 'ngochan_dn',
    locationName: 'Phố đi bộ Nguyễn Huệ, Quận 1, TP.HCM',
    startsAt: '01/12/2026 18:30',
    currentMembers: 4,
    maxMembers: 6,
    targetGender: 'all',
    joinPolicy: 'everyone',
    status: 'open',
    members: [
      { name: 'Lý Ngọc Hân', role: 'host', checkedIn: false },
      { name: 'Trần Kim Ngân', role: 'member', checkedIn: false },
    ],
    auditLogs: [],
  },
  {
    id: 'ACT-908',
    title: 'Cầu lông giao lưu khu vực Chùa Bà',
    categoryId: 'badminton',
    hostName: 'Ngô Tấn Phát',
    hostUsername: 'tanphat_bot',
    locationName: 'Nhà thi đấu Thủ Dầu Một, Bình Dương',
    startsAt: '30/11/2026 19:00',
    currentMembers: 1,
    maxMembers: 4,
    targetGender: 'all',
    joinPolicy: 'everyone',
    status: 'cancelled',
    cancelReason: 'Admin hủy do tài khoản Host đang bị khóa vì spam.',
    members: [{ name: 'Ngô Tấn Phát', role: 'host', checkedIn: false }],
    auditLogs: [
      {
        id: 'alog-2',
        action: 'Hủy hoạt động bắt buộc',
        reason: 'Host vi phạm quy tắc cộng đồng & bị khóa tài khoản.',
        actor: 'Nguyễn Văn Thơm',
        time: '30/11/2026 17:15',
      },
    ],
  },
];

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  '';

function headers(extra?: Record<string, string>) {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export async function GET() {
  let categories: ActivityCategoryRecord[] = DEFAULT_CATEGORIES;
  let categoriesSource: 'supabase' | 'demo' = 'demo';

  let activities: UserActivityRecord[] = DEMO_ACTIVITIES;
  let activitiesSource: 'supabase' | 'demo' = 'demo';

  if (SUPABASE_URL && SUPABASE_KEY) {
    // 1. Đọc danh mục hoạt động thật từ public.activity_categories (nếu đã chạy Migration 049)
    try {
      const catRes = await fetch(
        `${SUPABASE_URL}/rest/v1/activity_categories?select=*&order=sort_order.asc,name.asc`,
        { headers: headers(), cache: 'no-store' }
      );
      if (catRes.ok) {
        const rows = (await catRes.json()) as Record<string, unknown>[];
        if (rows.length > 0) {
          categories = rows.map((r) => ({
            id: String(r.id),
            name: String(r.name),
            icon: String(r.icon || '🎯'),
            groupType: String(r.group_type || 'sport') as ActivityGroupType,
            defaultMaxMembers: Number(r.default_max_members || 4),
            defaultTitleTemplate: String(r.default_title_template || ''),
            defaultLocationHint: String(r.default_location_hint || ''),
            isActive: r.is_active !== false,
            sortOrder: Number(r.sort_order || 100),
          }));
          categoriesSource = 'supabase';
        }
      }
    } catch {
      // Giữ danh mục mặc định nếu chưa chạy Migration 049
    }

    // 2. Đọc hoạt động người dùng từ public.activities nếu có quyền đọc và có dữ liệu
    try {
      const actRes = await fetch(
        `${SUPABASE_URL}/rest/v1/activities?select=id,creator_id,title,type,category_id,location_name,starts_at,max_members,status,target_gender,join_policy,admin_cancel_reason&order=created_at.desc&limit=50`,
        { headers: headers(), cache: 'no-store' }
      );
      if (actRes.ok) {
        const rows = (await actRes.json()) as Record<string, unknown>[];
        if (rows.length > 0) {
          // Thử đọc tên Host thật từ profiles & số thành viên từ activity_members
          const creatorIds = Array.from(
            new Set(rows.map((r) => String(r.creator_id || '')).filter(Boolean))
          );
          const actIds = rows.map((r) => String(r.id || '')).filter(Boolean);

          const profileMap = new Map<string, { displayName: string; username: string }>();
          const memberCountMap = new Map<string, number>();

          await Promise.all([
            creatorIds.length > 0
              ? fetch(
                  `${SUPABASE_URL}/rest/v1/profiles?select=id,display_name,username&id=in.(${creatorIds.join(',')})`,
                  { headers: headers(), cache: 'no-store' }
                )
                  .then((r) => (r.ok ? r.json() : []))
                  .then((profs: Record<string, unknown>[]) => {
                    profs.forEach((p) =>
                      profileMap.set(String(p.id), {
                        displayName: String(p.display_name || 'Thành viên InRealLife'),
                        username: String(p.username || 'host'),
                      })
                    );
                  })
                  .catch(() => {})
              : Promise.resolve(),
            actIds.length > 0
              ? fetch(
                  `${SUPABASE_URL}/rest/v1/activity_members?select=activity_id,status&activity_id=in.(${actIds.join(',')})`,
                  { headers: headers(), cache: 'no-store' }
                )
                  .then((r) => (r.ok ? r.json() : []))
                  .then((mems: Record<string, unknown>[]) => {
                    mems.forEach((m) => {
                      if (String(m.status || 'joined') !== 'left') {
                        const aid = String(m.activity_id);
                        memberCountMap.set(aid, (memberCountMap.get(aid) || 0) + 1);
                      }
                    });
                  })
                  .catch(() => {})
              : Promise.resolve(),
          ]);

          activities = rows.map((r) => {
            const fullId = String(r.id || '');
            const creatorId = String(r.creator_id || '');
            const hostProf = profileMap.get(creatorId);
            const rawType = String(r.type || 'sport');
            const catId = String(
              r.category_id || (rawType === 'sport' ? 'badminton' : rawType)
            );
            const rawStart = String(r.starts_at || '');
            const formattedStart = rawStart
              ? new Date(rawStart).toLocaleString('vi-VN', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Chưa hẹn giờ';

            return {
              id: fullId,
              shortId: fullId.slice(0, 8).toUpperCase(),
              title: String(r.title || 'Hoạt động'),
              categoryId: catId,
              hostName: hostProf?.displayName || 'Thành viên InRealLife',
              hostUsername: hostProf?.username || 'host',
              locationName: String(r.location_name || 'Chưa rõ địa điểm'),
              startsAt: formattedStart,
              currentMembers: memberCountMap.get(fullId) || 1,
              maxMembers: Number(r.max_members || 4),
              targetGender: (String(r.target_gender || 'all') as UserActivityRecord['targetGender']),
              joinPolicy: (String(r.join_policy || 'everyone') as UserActivityRecord['joinPolicy']),
              status: (String(r.status || 'open') as UserActivityRecord['status']),
              cancelReason: r.admin_cancel_reason ? String(r.admin_cancel_reason) : undefined,
              members: [
                {
                  name: hostProf?.displayName || 'Chủ phòng (Host)',
                  role: 'host',
                  checkedIn: false,
                },
              ],
              auditLogs: [],
            };
          });
          activitiesSource = 'supabase';
        }
      }
    } catch {
      // Fallback DEMO_ACTIVITIES
    }
  }

  return NextResponse.json({
    categoriesSource,
    activitiesSource,
    categories,
    activities,
  });
}

export async function POST(req: NextRequest) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return NextResponse.json({ synced: false, error: 'Thiếu cấu hình Supabase.' }, { status: 500 });
  }

  try {
    const body = await req.json();
    if (body.resource === 'category') {
      const c = body.data as ActivityCategoryRecord;
      const res = await fetch(`${SUPABASE_URL}/rest/v1/activity_categories`, {
        method: 'POST',
        headers: headers({ Prefer: 'resolution=merge-duplicates,return=representation' }),
        body: JSON.stringify({
          id: c.id,
          name: c.name,
          icon: c.icon,
          group_type: c.groupType,
          default_max_members: c.defaultMaxMembers,
          default_title_template: c.defaultTitleTemplate,
          default_location_hint: c.defaultLocationHint,
          is_active: c.isActive,
          sort_order: c.sortOrder,
        }),
      });
      if (!res.ok) {
        return NextResponse.json({ synced: false, error: await res.text() }, { status: res.status });
      }
      return NextResponse.json({ synced: true });
    }
    return NextResponse.json({ synced: false, error: 'Resource không hợp lệ.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { synced: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return NextResponse.json({ synced: false }, { status: 500 });
  }

  try {
    const body = await req.json();
    if (body.resource === 'category') {
      const { id, isActive, name, icon, groupType, defaultMaxMembers, defaultTitleTemplate, defaultLocationHint } =
        body.data;
      const patch: Record<string, unknown> = {};
      if (isActive !== undefined) patch.is_active = Boolean(isActive);
      if (name !== undefined) patch.name = name;
      if (icon !== undefined) patch.icon = icon;
      if (groupType !== undefined) patch.group_type = groupType;
      if (defaultMaxMembers !== undefined) patch.default_max_members = Number(defaultMaxMembers);
      if (defaultTitleTemplate !== undefined) patch.default_title_template = defaultTitleTemplate;
      if (defaultLocationHint !== undefined) patch.default_location_hint = defaultLocationHint;

      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/activity_categories?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          headers: headers(),
          body: JSON.stringify(patch),
        }
      );
      return NextResponse.json({ synced: res.ok }, { status: res.ok ? 200 : res.status });
    }

    if (body.resource === 'activity') {
      const { id, status, cancelReason } = body.data;
      const patch: Record<string, unknown> = { status };
      if (cancelReason !== undefined) patch.admin_cancel_reason = cancelReason;
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/activities?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          headers: headers(),
          body: JSON.stringify(patch),
        }
      );
      return NextResponse.json({ synced: res.ok }, { status: res.ok ? 200 : res.status });
    }

    return NextResponse.json({ synced: false }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { synced: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return NextResponse.json(
      { synced: false, error: 'Thiếu cấu hình Supabase.' },
      { status: 500 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const queryId = searchParams.get('id');
    let ids: string[] = [];

    if (queryId) {
      ids = [queryId.trim()];
    } else {
      const body = (await req.json().catch(() => ({}))) as { ids?: string[] };
      if (Array.isArray(body.ids)) {
        ids = body.ids.map((v) => String(v).trim()).filter(Boolean);
      }
    }

    if (ids.length === 0) {
      return NextResponse.json(
        { synced: false, error: 'Thiếu mã hoạt động cần xóa.' },
        { status: 400 }
      );
    }

    const filter =
      ids.length === 1
        ? `id=eq.${encodeURIComponent(ids[0])}`
        : `id=in.(${ids.map((id) => encodeURIComponent(id)).join(',')})`;

    const res = await fetch(`${SUPABASE_URL}/rest/v1/activities?${filter}`, {
      method: 'DELETE',
      headers: headers({ Prefer: 'return=representation' }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { synced: false, error: `Supabase trả lỗi ${res.status}: ${errText}` },
        { status: res.status }
      );
    }

    const deletedRows = (await res.json().catch(() => [])) as Record<string, unknown>[];
    if (deletedRows.length === 0) {
      return NextResponse.json({
        synced: false,
        deletedCount: 0,
        error:
          'Supabase không xóa được dòng nào (RLS chặn quyền anon). Hãy đảm bảo đã dán SUPABASE_SERVICE_ROLE_KEY vào tệp .env.local và khởi động lại Web Admin.',
      });
    }

    return NextResponse.json({
      synced: true,
      deletedCount: deletedRows.length,
    });
  } catch (err) {
    return NextResponse.json(
      { synced: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
