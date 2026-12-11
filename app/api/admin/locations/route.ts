import { NextRequest, NextResponse } from 'next/server';

export interface PublicLocationRecord {
  id: string;
  osmId?: string | null;
  name: string;
  provinceCode: string;
  provinceName: string;
  district: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  isApproved: boolean;
  description: string;
  currentChestType?: string | null;
  attachedQuestTitle?: string | null;
  attachedQuestType?: 'ai_camera_ocr' | 'ai_camera_scene' | 'trivia_history' | 'doraemon_chain' | null;
  source: 'admin' | 'osm' | 'community';
  suggestedBy: string;
  createdAt?: string;
}

const FALLBACK_LOCATIONS: PublicLocationRecord[] = [
  {
    id: 'LOC_BD_01',
    name: 'Chùa Bà Thiên Hậu Thủ Dầu Một',
    provinceCode: 'BINH_DUONG',
    provinceName: 'Tỉnh Bình Dương',
    district: 'TP. Thủ Dầu Một',
    category: 'Di tích lịch sử & Tôn giáo',
    address: 'Số 4 đường Nguyễn Du, TP. Thủ Dầu Một',
    lat: 10.9805,
    lng: 106.6534,
    isApproved: true,
    description: 'Trung tâm lễ hội văn hóa Rằm tháng Giêng lớn nhất miền Đông Nam Bộ.',
    currentChestType: 'CHEST_GOLD',
    attachedQuestTitle: 'Bí Ẩn Tấm Bia Khắc Năm Trùng Tu Chùa Bà',
    attachedQuestType: 'ai_camera_ocr',
    source: 'admin',
    suggestedBy: 'Sở VHTT & Du lịch',
  },
  {
    id: 'LOC_BD_02',
    name: 'Đình Thần Tân An',
    provinceCode: 'BINH_DUONG',
    provinceName: 'Tỉnh Bình Dương',
    district: 'TP. Thủ Dầu Một',
    category: 'Di tích kiến trúc nghệ thuật',
    address: 'Phường Tân An, TP. Thủ Dầu Một',
    lat: 11.0021,
    lng: 106.6432,
    isApproved: true,
    description: 'Di tích lịch sử hơn 150 năm tuổi với nghệ thuật điêu khắc gỗ tinh xảo.',
    currentChestType: 'CHEST_SILVER',
    attachedQuestTitle: 'Trắc nghiệm Thế kỷ xây dựng Đình Tân An',
    attachedQuestType: 'trivia_history',
    source: 'admin',
    suggestedBy: 'Ban Quản lý Di tích',
  },
  {
    id: 'LOC_BD_03',
    name: 'Công viên Trung tâm Thành Phố Mới Bình Dương',
    provinceCode: 'BINH_DUONG',
    provinceName: 'Tỉnh Bình Dương',
    district: 'TP. Thủ Dầu Một',
    category: 'Công viên công cộng',
    address: 'Đường Hùng Vương, P. Hòa Phú, TP. Thủ Dầu Một',
    lat: 11.0543,
    lng: 106.6672,
    isApproved: false,
    description: 'Quần thể công viên hồ nước 75 hecta với suối nhân tạo và đường chạy bộ.',
    currentChestType: null,
    attachedQuestTitle: null,
    attachedQuestType: null,
    source: 'community',
    suggestedBy: 'Thợ săn NguyenVanA',
  },
  {
    id: 'LOC_BD_04',
    name: 'Làng Nghề Gốm Sứ Lái Thiêu',
    provinceCode: 'BINH_DUONG',
    provinceName: 'Tỉnh Bình Dương',
    district: 'TP. Thuận An',
    category: 'Di sản làng nghề truyền thống',
    address: 'Phường Lái Thiêu, TP. Thuận An',
    lat: 10.9125,
    lng: 106.698,
    isApproved: true,
    description: 'Làng gốm đỏ, gốm men xanh cổ truyền bên bờ sông Sài Gòn hơn 150 năm.',
    currentChestType: 'CHEST_WOOD',
    attachedQuestTitle: 'Nhận diện Heo Đất Lái Thiêu bằng Camera AI',
    attachedQuestType: 'ai_camera_scene',
    source: 'admin',
    suggestedBy: 'Hiệp hội Gốm Sứ',
  },
  {
    id: 'LOC_BD_05',
    name: 'Vườn Cây Ăn Trái Cầu Ngang Lái Thiêu',
    provinceCode: 'BINH_DUONG',
    provinceName: 'Tỉnh Bình Dương',
    district: 'TP. Thuận An',
    category: 'Danh thắng sinh thái',
    address: 'Xã An Sơn, TP. Thuận An',
    lat: 10.921,
    lng: 106.6912,
    isApproved: false,
    description: 'Vựa măng cụt, dâu da, sầu riêng đặc sản sông nước xanh mát.',
    currentChestType: null,
    attachedQuestTitle: null,
    attachedQuestType: null,
    source: 'community',
    suggestedBy: 'Thợ săn LeThao',
  },
  {
    id: 'LOC_BD_06',
    name: 'Di Tích Lò Lu Đại Hưng',
    provinceCode: 'BINH_DUONG',
    provinceName: 'Tỉnh Bình Dương',
    district: 'TP. Tân Uyên',
    category: 'Di tích lịch sử & Làng nghề',
    address: 'Xã Tân Phước Khánh, TP. Tân Uyên',
    lat: 11.025,
    lng: 106.752,
    isApproved: true,
    description: 'Lò gốm cổ hình vòm dài nung lu khạp bằng củi lâu đời nhất Nam Bộ.',
    currentChestType: 'CHEST_SILVER',
    attachedQuestTitle: 'Lịch Sử Gốm Sứ Lò Lu Đại Hưng',
    attachedQuestType: 'trivia_history',
    source: 'admin',
    suggestedBy: 'Bảo tàng Tỉnh Bình Dương',
  },
  {
    id: 'LOC_BD_07',
    name: 'Địa Đạo Tam Giác Sắt Tây Nam Bến Cát',
    provinceCode: 'BINH_DUONG',
    provinceName: 'Tỉnh Bình Dương',
    district: 'TP. Bến Cát',
    category: 'Di tích lịch sử quốc gia',
    address: 'Xã An Tây, TP. Bến Cát',
    lat: 11.1462,
    lng: 106.5281,
    isApproved: true,
    description: 'Hệ thống địa đạo kháng chiến kiên cường vùng Tam Giác Sắt anh hùng.',
    currentChestType: 'CHEST_ANCIENT_TREE',
    attachedQuestTitle: 'Chuỗi Doraemon: Giải mã Mật đạo Bến Cát',
    attachedQuestType: 'doraemon_chain',
    source: 'admin',
    suggestedBy: 'Ban Quản lý Di tích',
  },
  {
    id: 'LOC_BD_08',
    name: 'Chùa Núi Châu Thới',
    provinceCode: 'BINH_DUONG',
    provinceName: 'Tỉnh Bình Dương',
    district: 'TP. Dĩ An',
    category: 'Di tích danh thắng & Tôn giáo',
    address: 'Núi Châu Thới, Phường Bình An, TP. Dĩ An',
    lat: 10.9298,
    lng: 106.7915,
    isApproved: false,
    description: 'Ngôi chùa cổ tọa lạc trên đỉnh núi đá xanh độc đáo có từ thế kỷ 17.',
    currentChestType: null,
    attachedQuestTitle: null,
    attachedQuestType: null,
    source: 'community',
    suggestedBy: 'Thợ săn HoangNam',
  },
  {
    id: 'LOC_HCM_01',
    name: 'Chợ Bến Thành',
    provinceCode: 'HCM',
    provinceName: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    category: 'Di tích kiến trúc & Chợ di sản',
    address: 'Đường Lê Lợi, Phường Bến Thành, Quận 1',
    lat: 10.7725,
    lng: 106.698,
    isApproved: true,
    description: 'Biểu tượng văn hóa thương mại hơn 110 năm của Sài Gòn - TP.HCM.',
    currentChestType: 'CHEST_GOLD',
    attachedQuestTitle: 'Quét Tháp Đồng Hồ 4 Mặt Chợ Bến Thành',
    attachedQuestType: 'ai_camera_scene',
    source: 'admin',
    suggestedBy: 'Sở Du lịch TP.HCM',
  },
  {
    id: 'LOC_HCM_02',
    name: 'Dinh Độc Lập (Hội Trường Thống Nhất)',
    provinceCode: 'HCM',
    provinceName: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    category: 'Di tích quốc gia đặc biệt',
    address: '135 Nam Kỳ Khởi Nghĩa, Phường Bến Thành, Quận 1',
    lat: 10.777,
    lng: 106.6953,
    isApproved: true,
    description: 'Công trình kiến trúc hiện đại ghi dấu mốc lịch sử trưa 30/04/1975.',
    currentChestType: 'CHEST_GOLD',
    attachedQuestTitle: 'Thử thách Mật Mã Chìa Khóa Cổng Dinh 1975',
    attachedQuestType: 'trivia_history',
    source: 'admin',
    suggestedBy: 'Ban Quản lý Di tích',
  },
  {
    id: 'LOC_HCM_03',
    name: 'Công Viên Tao Đàn',
    provinceCode: 'HCM',
    provinceName: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    category: 'Công viên công cộng',
    address: 'Trương Định, Phường Bến Thành, Quận 1',
    lat: 10.7742,
    lng: 106.6921,
    isApproved: true,
    description: 'Lá phổi xanh trung tâm Sài Gòn với hàng cây Dầu Rái cổ thụ trăm tuổi.',
    currentChestType: 'CHEST_WOOD',
    attachedQuestTitle: 'Cây Cổ Thụ Già Nhất Công Viên Tao Đàn',
    attachedQuestType: 'ai_camera_scene',
    source: 'admin',
    suggestedBy: 'Thợ săn MinhLee',
  },
  {
    id: 'LOC_HCM_04',
    name: 'Cầu Mống (Cầu Sắt Cổ)',
    provinceCode: 'HCM',
    provinceName: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    category: 'Di tích kiến trúc cầu thép',
    address: 'Nối Bến Vân Đồn (Q.4) và Võ Văn Kiệt (Q.1)',
    lat: 10.7692,
    lng: 106.7051,
    isApproved: true,
    description: 'Cây cầu sắt cổ xây dựng từ thời Pháp bắc qua rạch Bến Nghé thơ mộng.',
    currentChestType: 'CHEST_SILVER',
    attachedQuestTitle: 'Chuỗi Doraemon: Bức Thư Cổ Mố Cầu Mống',
    attachedQuestType: 'doraemon_chain',
    source: 'admin',
    suggestedBy: 'Cộng đồng Thợ săn',
  },
  {
    id: 'LOC_HCM_05',
    name: 'Hộp Mật Thư Biệt Động Sài Gòn',
    provinceCode: 'HCM',
    provinceName: 'TP. Hồ Chí Minh',
    district: 'Quận 3',
    category: 'Di tích lịch sử kháng chiến',
    address: '113A Đặng Dung, Quận 3',
    lat: 10.7812,
    lng: 106.6895,
    isApproved: false,
    description: 'Hầm bí mật chứa vũ khí và thư từ tình báo thời kháng chiến.',
    currentChestType: null,
    attachedQuestTitle: null,
    attachedQuestType: null,
    source: 'community',
    suggestedBy: 'Thợ săn TranKiet',
  },
  {
    id: 'LOC_HCM_06',
    name: 'Địa Đạo Củ Chi (Bến Dược)',
    provinceCode: 'HCM',
    provinceName: 'TP. Hồ Chí Minh',
    district: 'Huyện Củ Chi',
    category: 'Di tích lịch sử quốc gia đặc biệt',
    address: 'Ấp Phú Hiệp, Xã Phú Mỹ Hưng, Huyện Củ Chi',
    lat: 11.1448,
    lng: 106.4632,
    isApproved: true,
    description: 'Mạng lưới đường hầm quân sự dài hơn 250km lừng danh thế giới.',
    currentChestType: 'CHEST_ANCIENT_TREE',
    attachedQuestTitle: 'Giải mã Bản đồ Hầm ngầm Củ Chi',
    attachedQuestType: 'doraemon_chain',
    source: 'admin',
    suggestedBy: 'Khu Di tích Lịch sử',
  },
  {
    id: 'LOC_DNAI_01',
    name: 'Khu Danh Thắng Núi Bửu Long',
    provinceCode: 'DONG_NAI',
    provinceName: 'Tỉnh Đồng Nai',
    district: 'TP. Biên Hòa',
    category: 'Danh thắng thiên nhiên',
    address: 'Huỳnh Văn Nghệ, Kp 4, TP. Biên Hòa',
    lat: 10.9715,
    lng: 106.8042,
    isApproved: true,
    description: 'Hồ Long Ẩn nước trong xanh ôm trọn các vách đá hoa cương sừng sững.',
    currentChestType: 'CHEST_SILVER',
    attachedQuestTitle: 'Quét Tháp Chùa trên Đỉnh Bửu Long',
    attachedQuestType: 'ai_camera_scene',
    source: 'admin',
    suggestedBy: 'Khu du lịch Bửu Long',
  },
  {
    id: 'LOC_DNAI_02',
    name: 'Di Chỉ Khảo Cổ Mộ Cự Thạch Hàng Gòn',
    provinceCode: 'DONG_NAI',
    provinceName: 'Tỉnh Đồng Nai',
    district: 'TP. Long Khánh',
    category: 'Di tích khảo cổ quốc gia',
    address: 'Xã Hàng Gòn, TP. Long Khánh',
    lat: 10.923,
    lng: 107.241,
    isApproved: true,
    description: 'Hầm mộ bằng những tấm đá hoa cương khổng lồ có niên đại hơn 2000 năm.',
    currentChestType: 'CHEST_GOLD',
    attachedQuestTitle: 'Bí Ẩn Mộ Cự Thạch Cổ Đại Đông Nam Bộ',
    attachedQuestType: 'trivia_history',
    source: 'admin',
    suggestedBy: 'Bảo tàng Tỉnh Đồng Nai',
  },
];

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  '';

function sbHeaders(extra?: Record<string, string>) {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

function mapRow(r: Record<string, unknown>): PublicLocationRecord {
  return {
    id: String(r.id || ''),
    osmId: r.osm_id ? String(r.osm_id) : null,
    name: String(r.name || ''),
    provinceCode: String(r.province_code || 'HCM'),
    provinceName: String(r.province_name || 'TP. Hồ Chí Minh'),
    district: String(r.district || 'Trung tâm'),
    category: String(r.category || 'Công viên công cộng'),
    address: String(r.address || ''),
    lat: Number(r.lat || 0),
    lng: Number(r.lng || 0),
    isApproved: Boolean(r.is_approved),
    description: String(r.description || ''),
    currentChestType: r.current_chest_type ? String(r.current_chest_type) : null,
    attachedQuestTitle: r.attached_quest_title ? String(r.attached_quest_title) : null,
    attachedQuestType: (r.attached_quest_type || null) as PublicLocationRecord['attachedQuestType'],
    source: (String(r.source || 'admin') as PublicLocationRecord['source']),
    suggestedBy: String(r.suggested_by || 'Admin Hệ Thống'),
    createdAt: r.created_at ? String(r.created_at) : undefined,
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const province = (searchParams.get('province') || 'all').trim();
  const district = (searchParams.get('district') || 'all').trim();
  const status = (searchParams.get('status') || 'all').trim();
  const category = (searchParams.get('category') || 'all').trim();
  const q = (searchParams.get('q') || '').trim().toLowerCase();

  let locations: PublicLocationRecord[] = FALLBACK_LOCATIONS;
  let source: 'supabase' | 'fallback' = 'fallback';

  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/public_locations?select=*&order=created_at.desc,id.asc&limit=500`,
        { headers: sbHeaders(), cache: 'no-store' }
      );
      if (res.ok) {
        const rows = (await res.json()) as Record<string, unknown>[];
        locations = rows.map(mapRow);
        source = 'supabase';
      }
    } catch {
      // Fallback sang danh sách mẫu khi chưa chạy Migration 050
    }
  }

  // Lọc trên server nếu caller truyền tham số lọc (cũng trả thêm allLocations khi không lọc để UI tính đếm chính xác)
  const filtered = locations.filter((loc) => {
    if (province !== 'all' && loc.provinceCode !== province) return false;
    if (district !== 'all' && loc.district !== district) return false;
    if (status === 'approved' && !loc.isApproved) return false;
    if (status === 'pending' && loc.isApproved) return false;
    if (category !== 'all' && loc.category !== category) return false;
    if (q) {
      const hit =
        loc.name.toLowerCase().includes(q) ||
        loc.district.toLowerCase().includes(q) ||
        loc.address.toLowerCase().includes(q) ||
        loc.id.toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  return NextResponse.json({
    source,
    locations: filtered,
    total: locations.length,
  });
}

export async function POST(req: NextRequest) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return NextResponse.json({ synced: false, error: 'Thiếu cấu hình Supabase.' }, { status: 500 });
  }

  try {
    const body = await req.json();
    const list: Partial<PublicLocationRecord>[] = Array.isArray(body.locations)
      ? body.locations
      : [body];

    const payload = list.map((loc) => ({
      id: String(loc.id || `LOC_${Date.now()}_${Math.floor(Math.random() * 1000)}`),
      osm_id: loc.osmId || null,
      name: String(loc.name || '').trim(),
      province_code: String(loc.provinceCode || 'HCM'),
      province_name: String(loc.provinceName || 'TP. Hồ Chí Minh'),
      district: String(loc.district || 'Trung tâm'),
      category: String(loc.category || 'Công viên công cộng'),
      address: String(loc.address || '').trim(),
      lat: Number(loc.lat || 10.7769),
      lng: Number(loc.lng || 106.7009),
      is_approved: Boolean(loc.isApproved),
      description: String(loc.description || '').trim(),
      current_chest_type: loc.currentChestType || null,
      attached_quest_title: loc.attachedQuestTitle || null,
      attached_quest_type: loc.attachedQuestType || null,
      source: loc.source || 'admin',
      suggested_by: String(loc.suggestedBy || 'Admin Hệ Thống'),
    }));

    const res = await fetch(`${SUPABASE_URL}/rest/v1/public_locations`, {
      method: 'POST',
      headers: sbHeaders({ Prefer: 'resolution=merge-duplicates,return=representation' }),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      return NextResponse.json(
        { synced: false, error: await res.text() },
        { status: res.status }
      );
    }

    const saved = (await res.json()) as Record<string, unknown>[];
    return NextResponse.json({ synced: true, locations: saved.map(mapRow) });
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
    const body = (await req.json()) as {
      id?: string;
      ids?: string[];
      isApproved?: boolean;
      currentChestType?: string | null;
      attachedQuestTitle?: string | null;
      attachedQuestType?: string | null;
      provinceCode?: string;
      provinceName?: string;
      district?: string;
      category?: string;
    };

    const ids = Array.isArray(body.ids)
      ? body.ids.filter(Boolean)
      : body.id
      ? [body.id]
      : [];

    if (ids.length === 0) {
      return NextResponse.json({ synced: false, error: 'Thiếu ID địa điểm.' }, { status: 400 });
    }

    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.isApproved !== undefined) patch.is_approved = Boolean(body.isApproved);
    if (body.currentChestType !== undefined) patch.current_chest_type = body.currentChestType;
    if (body.attachedQuestTitle !== undefined) patch.attached_quest_title = body.attachedQuestTitle;
    if (body.attachedQuestType !== undefined) patch.attached_quest_type = body.attachedQuestType;
    if (body.provinceCode !== undefined) patch.province_code = body.provinceCode;
    if (body.provinceName !== undefined) patch.province_name = body.provinceName;
    if (body.district !== undefined) patch.district = body.district;
    if (body.category !== undefined) patch.category = body.category;

    const filter =
      ids.length === 1
        ? `id=eq.${encodeURIComponent(ids[0])}`
        : `id=in.(${ids.map((v) => encodeURIComponent(v)).join(',')})`;

    const res = await fetch(`${SUPABASE_URL}/rest/v1/public_locations?${filter}`, {
      method: 'PATCH',
      headers: sbHeaders({ Prefer: 'return=representation' }),
      body: JSON.stringify(patch),
    });

    if (!res.ok) {
      return NextResponse.json({ synced: false, error: await res.text() }, { status: res.status });
    }

    const updated = (await res.json().catch(() => [])) as Record<string, unknown>[];
    return NextResponse.json({ synced: updated.length > 0, updatedCount: updated.length });
  } catch (err) {
    return NextResponse.json(
      { synced: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return NextResponse.json({ synced: false }, { status: 500 });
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
      return NextResponse.json({ synced: false, error: 'Thiếu ID địa điểm cần xóa.' }, { status: 400 });
    }

    const filter =
      ids.length === 1
        ? `id=eq.${encodeURIComponent(ids[0])}`
        : `id=in.(${ids.map((v) => encodeURIComponent(v)).join(',')})`;

    const res = await fetch(`${SUPABASE_URL}/rest/v1/public_locations?${filter}`, {
      method: 'DELETE',
      headers: sbHeaders({ Prefer: 'return=representation' }),
    });

    if (!res.ok) {
      return NextResponse.json({ synced: false, error: await res.text() }, { status: res.status });
    }

    const deleted = (await res.json().catch(() => [])) as Record<string, unknown>[];
    return NextResponse.json({ synced: deleted.length > 0, deletedCount: deleted.length });
  } catch (err) {
    return NextResponse.json(
      { synced: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
