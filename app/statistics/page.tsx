'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Download,
  ArrowUpRight,
  ArrowDownRight,
  BarChart2,
  TrendingUp,
  ChevronRight,
  Clock,
  MapPin,
} from 'lucide-react';

import type { AdminStatsResponse } from '../api/admin/stats/route';

type TimeRange = 'today' | '7d' | '30d';
type RegionKey = 'all' | 'HCM' | 'BINH_DUONG' | 'DONG_NAI';
type ChartType = 'line' | 'bar';

interface TrendPoint {
  label: string;
  solo: number;
  group: number;
}

interface PeakSlot {
  slot: string;
  percent: number;
  count: number;
}

interface TopPlace {
  name: string;
  area: string;
  checkins: number;
  percent: number;
}

const REGION_FACTOR: Record<RegionKey, number> = {
  all: 1,
  HCM: 0.48,
  BINH_DUONG: 0.31,
  DONG_NAI: 0.21,
};

const RANGE_MULTIPLIER: Record<TimeRange, number> = {
  today: 1,
  '7d': 6.4,
  '30d': 24.8,
};

const BASE_TRENDS: Record<TimeRange, TrendPoint[]> = {
  today: [
    { label: '06h', solo: 48, group: 32 },
    { label: '09h', solo: 112, group: 86 },
    { label: '12h', solo: 95, group: 74 },
    { label: '15h', solo: 146, group: 138 },
    { label: '18h', solo: 218, group: 264 },
    { label: '21h', solo: 164, group: 192 },
  ],
  '7d': [
    { label: 'T2', solo: 410, group: 365 },
    { label: 'T3', solo: 455, group: 420 },
    { label: 'T4', solo: 492, group: 468 },
    { label: 'T5', solo: 530, group: 515 },
    { label: 'T6', solo: 615, group: 690 },
    { label: 'T7', solo: 740, group: 895 },
    { label: 'CN', solo: 695, group: 840 },
  ],
  '30d': [
    { label: 'Tuần 1', solo: 3120, group: 3480 },
    { label: 'Tuần 2', solo: 3490, group: 3920 },
    { label: 'Tuần 3', solo: 3780, group: 4310 },
    { label: 'Tuần 4', solo: 4150, group: 4860 },
  ],
};

const TOP_PLACES_BY_REGION: Record<RegionKey, TopPlace[]> = {
  all: [
    { name: 'Bưu điện Trung tâm', area: 'Quận 1, TP.HCM', checkins: 1240, percent: 100 },
    { name: 'Chùa Bà Thiên Hậu', area: 'Thủ Dầu Một, Bình Dương', checkins: 985, percent: 79 },
    { name: 'Phố đi bộ Nguyễn Huệ', area: 'Quận 1, TP.HCM', checkins: 870, percent: 70 },
    { name: 'Công viên Thành Phố Mới', area: 'Thủ Dầu Một, Bình Dương', checkins: 712, percent: 57 },
    { name: 'Khu du lịch Bửu Long', area: 'Biên Hòa, Đồng Nai', checkins: 640, percent: 52 },
  ],
  HCM: [
    { name: 'Bưu điện Trung tâm', area: 'Quận 1', checkins: 1240, percent: 100 },
    { name: 'Phố đi bộ Nguyễn Huệ', area: 'Quận 1', checkins: 870, percent: 70 },
    { name: 'Công viên Bến Bạch Đằng', area: 'Quận 1', checkins: 745, percent: 60 },
    { name: 'Dinh Độc Lập', area: 'Quận 1', checkins: 620, percent: 50 },
    { name: 'Hồ Con Rùa', area: 'Quận 3', checkins: 530, percent: 43 },
  ],
  BINH_DUONG: [
    { name: 'Chùa Bà Thiên Hậu', area: 'TP. Thủ Dầu Một', checkins: 985, percent: 100 },
    { name: 'Công viên Thành Phố Mới', area: 'TP. Thủ Dầu Một', checkins: 712, percent: 72 },
    { name: 'Đình Thần Tân An', area: 'TP. Thủ Dầu Một', checkins: 580, percent: 59 },
    { name: 'Làng Nghề Gốm Lái Thiêu', area: 'Thuận An', checkins: 495, percent: 50 },
    { name: 'Khu di tích Địa đạo Tam Giác Sắt', area: 'Bến Cát', checkins: 390, percent: 40 },
  ],
  DONG_NAI: [
    { name: 'Khu du lịch Bửu Long', area: 'TP. Biên Hòa', checkins: 640, percent: 100 },
    { name: 'Văn miếu Trấn Biên', area: 'TP. Biên Hòa', checkins: 518, percent: 81 },
    { name: 'Công viên Biên Hùng', area: 'TP. Biên Hòa', checkins: 432, percent: 68 },
    { name: 'Đảo Ó - Đồng Trường', area: 'Vĩnh Cửu', checkins: 340, percent: 53 },
    { name: 'Di chỉ Mộ Cự Thạch Hàng Gòn', area: 'TP. Long Khánh', checkins: 275, percent: 43 },
  ],
};

const PEAK_HOURS: PeakSlot[] = [
  { slot: '17:00 – 19:30', percent: 94, count: 1840 },
  { slot: '19:30 – 21:30', percent: 76, count: 1490 },
  { slot: '07:00 – 09:30', percent: 52, count: 1020 },
];

export default function StatisticsDashboardPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>('7d');
  const [region, setRegion] = useState<RegionKey>('all');
  const [chartType, setChartType] = useState<ChartType>('line');
  const [hoveredIdx, setHoveredIdx] = useState<number>(0);

  // Live stats from Supabase (/api/admin/stats: users, activities, items)
  const [liveStats, setLiveStats] = useState<AdminStatsResponse | null>(null);
  const [statsLoaded, setStatsLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch('/api/admin/stats', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AdminStatsResponse | null) => {
        if (mounted && data) {
          setLiveStats(data);
        }
      })
      .finally(() => {
        if (mounted) setStatsLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const usersLive = Boolean(
    liveStats &&
      (liveStats.users.source === 'supabase' || liveStats.users.source === 'supabase_profiles') &&
      liveStats.users.total !== null
  );

  // Derived Tier 2 metrics: Tổng người dùng, Tài khoản bị khóa, Tổng hoạt động dùng dữ liệu động từ Supabase
  const metrics = useMemo(() => {
    const rf = REGION_FACTOR[region];
    const rm = RANGE_MULTIPLIER[timeRange];
    const realTotalUsers = usersLive && liveStats?.users.total != null ? liveStats.users.total : null;
    const realNewUsers = liveStats
      ? timeRange === 'today'
        ? liveStats.users.newToday
        : timeRange === '7d'
        ? liveStats.users.new7d
        : liveStats.users.new30d
      : 0;
    const realLocked = usersLive && liveStats ? liveStats.users.locked : null;
    const realActivities =
      liveStats?.activities.source === 'supabase' && liveStats.activities.total != null
        ? liveStats.activities.total
        : null;

    return {
      totalUsers: realTotalUsers,
      newUsers: realNewUsers,
      onlineUsers:
        realTotalUsers != null
          ? Math.min(realTotalUsers, Math.max(0, Math.round(realTotalUsers * 0.18 * rf)))
          : 0,
      totalActivities:
        realActivities != null ? realActivities : Math.round(184 * rf * rm),
      activitiesLive: realActivities != null,
      totalPosts: Math.round(312 * rf * rm),
      lockedAccounts: realLocked,
      retentionRate: timeRange === 'today' ? 84.6 : timeRange === '7d' ? 78.4 : 71.9,
      churnRate: timeRange === 'today' ? 3.2 : timeRange === '7d' ? 5.8 : 8.4,
    };
  }, [region, timeRange, liveStats, usersLive]);

  // Derived Tier 3 trend data
  const trendData = useMemo(() => {
    const rf = REGION_FACTOR[region];
    return BASE_TRENDS[timeRange].map((pt) => ({
      label: pt.label,
      solo: Math.max(1, Math.round(pt.solo * rf)),
      group: Math.max(1, Math.round(pt.group * rf)),
    }));
  }, [region, timeRange]);

  const safeHoverIdx = Math.min(hoveredIdx, Math.max(0, trendData.length - 1));
  const activeTrend = trendData[safeHoverIdx] || { label: '-', solo: 0, group: 0 };

  const topPlaces = useMemo(() => {
    const scale = timeRange === 'today' ? 0.16 : timeRange === '7d' ? 1 : 3.6;
    return TOP_PLACES_BY_REGION[region].map((p) => ({
      ...p,
      checkins: Math.max(1, Math.round(p.checkins * scale)),
    }));
  }, [region, timeRange]);

  // Derived Tier 4 item counts (Live from Supabase)
  const itemStats = useMemo(() => {
    if (!liveStats) {
      return { total: 0, common: 0, rare: 0, epic: 0, legendary: 0 };
    }
    return {
      total: liveStats.items.total,
      common: liveStats.items.common,
      rare: liveStats.items.rare,
      epic: liveStats.items.epic,
      legendary: liveStats.items.legendary,
    };
  }, [liveStats]);

  const handleExportCsv = () => {
    const rows = [
      ['Chi so', 'Gia tri'],
      ['Khoang thoi gian', timeRange === 'today' ? 'Hom nay' : timeRange === '7d' ? '7 ngay' : '30 ngay'],
      ['Khu vuc', region],
      ['Tong nguoi dung', metrics.totalUsers != null ? String(metrics.totalUsers) : 'Chua ket noi'],
      ['Nguoi dung online', String(metrics.onlineUsers)],
      ['Tong hoat dong', String(metrics.totalActivities)],
      ['Tong bai viet', String(metrics.totalPosts)],
      ['Tai khoan bi khoa', metrics.lockedAccounts != null ? String(metrics.lockedAccounts) : '0'],
      ['Ty le quay lai (%)', `${metrics.retentionRate}%`],
      ['Ty le roi bo (%)', `${metrics.churnRate}%`],
      ['Tong vat pham (Supabase)', String(itemStats.total)],
      ['Vat pham Thuong', String(itemStats.common)],
      ['Vat pham Hiem', String(itemStats.rare)],
      ['Vat pham Su thi', String(itemStats.epic)],
      ['Vat pham Huyen thoai', String(itemStats.legendary)],
    ];
    const csvContent = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inreallife-thong-ke-${timeRange}-${region}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // SVG Chart Geometry
  const chartW = 680;
  const chartH = 230;
  const padL = 42;
  const padR = 18;
  const padT = 18;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const maxTrendVal = Math.max(
    10,
    ...trendData.flatMap((d) => [d.solo, d.group])
  );
  const niceMax = Math.ceil(maxTrendVal / 10) * 10;

  const getLineX = (idx: number) =>
    trendData.length <= 1
      ? padL + innerW / 2
      : padL + (idx / (trendData.length - 1)) * innerW;
  const getY = (val: number) => padT + innerH - (val / niceMax) * innerH;

  const groupPoints = trendData.map((d, i) => `${getLineX(i)},${getY(d.group)}`).join(' ');
  const soloPoints = trendData.map((d, i) => `${getLineX(i)},${getY(d.solo)}`).join(' ');

  return (
    <div className="page-container" style={{ gap: '22px' }}>
      {/* =================================================================
          TẦNG 1: THANH CÔNG CỤ NGANG GỌN 1 HÀNG + ĐƯỜNG LINE 100%
          ================================================================= */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <h1 className="page-title">Thống kê hệ thống</h1>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Bộ chọn thời gian: Hôm nay | 7 ngày | 30 ngày */}
            <div className="segment-group" role="tablist" aria-label="Chọn khoảng thời gian">
              {(
                [
                  { id: 'today', label: 'Hôm nay' },
                  { id: '7d', label: '7 ngày' },
                  { id: '30d', label: '30 ngày' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTimeRange(t.id)}
                  className={`segment-btn ${timeRange === t.id ? 'active' : ''}`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Lọc khu vực */}
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value as RegionKey)}
              className="filter-select"
              style={{ padding: '6px 11px' }}
              aria-label="Lọc theo khu vực"
            >
              <option value="all">Tất cả khu vực</option>
              <option value="HCM">TP. Hồ Chí Minh</option>
              <option value="BINH_DUONG">Tỉnh Bình Dương</option>
              <option value="DONG_NAI">Tỉnh Đồng Nai</option>
            </select>

            {/* Nút Xuất CSV */}
            <button
              type="button"
              onClick={handleExportCsv}
              className="btn-primary cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất CSV</span>
            </button>
          </div>
        </div>

        {/* Đường line chiếm 100% chiều rộng */}
        <div className="w-full h-px bg-[var(--border-color)]" />
      </div>

      {/* =================================================================
          TẦNG 2: TỔNG NGƯỜI DÙNG (KHÔNG BORDER) | LINE 50% | 6 CHỈ SỐ PHẢI
          ================================================================= */}
      <section className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Trái: Tổng người dùng (không border, dữ liệu động từ Supabase) */}
          <div className="lg:col-span-4 py-2">
            <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Tổng người dùng
            </div>
            <div className="mt-2 flex items-baseline gap-3 flex-wrap">
              <span className="text-4xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                {!statsLoaded
                  ? '—'
                  : metrics.totalUsers != null
                  ? metrics.totalUsers.toLocaleString('vi-VN')
                  : '—'}
              </span>
              {statsLoaded && usersLive ? (
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600 tabular-nums">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  +{metrics.newUsers} mới
                </span>
              ) : statsLoaded ? (
                <Link
                  href="/accounts"
                  className="text-xs font-medium text-amber-600 hover:underline"
                >
                  Cần SERVICE_ROLE_KEY →
                </Link>
              ) : null}
            </div>
          </div>

          {/* Đường line dọc 50% (chỉ hiển thị trên desktop) */}
          <div className="hidden lg:flex lg:col-span-1 justify-center items-center h-full">
            <div className="w-px h-14 bg-[var(--border-color)]" />
          </div>

          {/* Phải: 6 chỉ số vận hành (không border) */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5">
            <div>
              <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                <span>Người dùng online</span>
              </div>
              <div className="mt-1 text-xl font-bold text-[var(--text-primary)] tabular-nums">
                {metrics.onlineUsers.toLocaleString('vi-VN')}
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)]">Tổng hoạt động</div>
              <div className="mt-1 text-xl font-bold text-[var(--text-primary)] tabular-nums">
                {metrics.totalActivities.toLocaleString('vi-VN')}
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)]">Tổng bài viết</div>
              <div className="mt-1 text-xl font-bold text-[var(--text-primary)] tabular-nums">
                {metrics.totalPosts.toLocaleString('vi-VN')}
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)]">Tài khoản bị khóa</div>
              <div className="mt-1 text-xl font-bold text-red-600 tabular-nums">
                {!statsLoaded
                  ? '—'
                  : metrics.lockedAccounts != null
                  ? metrics.lockedAccounts.toLocaleString('vi-VN')
                  : '—'}
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)]">Tỷ lệ quay lại</div>
              <div className="mt-1 text-xl font-bold text-emerald-600 tabular-nums inline-flex items-baseline gap-1">
                <span>{metrics.retentionRate}%</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)]">Tỷ lệ rời bỏ</div>
              <div className="mt-1 text-xl font-bold text-amber-600 tabular-nums inline-flex items-baseline gap-1">
                <span>{metrics.churnRate}%</span>
                <ArrowDownRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>

        {/* Đường line ngang 50% căn giữa phía dưới Tầng 2 */}
        <div className="w-1/2 mx-auto h-px bg-[var(--border-color)]" />
      </section>

      {/* =================================================================
          TẦNG 3: XU HƯỚNG & GIỜ VÀNG — TỶ LỆ 2:1 (8 CỘT TRÁI / 4 CỘT PHẢI)
          ================================================================= */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Trái (8 cột): Biến động lượt tham gia Săn đơn vs. Nhóm theo ngày */}
        <div className="xl:col-span-8 surface-panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title" style={{ fontSize: '14.5px' }}>
                Biến động lượt tham gia Săn đơn vs. Nhóm
              </h2>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
                  <span>Nhóm:</span>
                  <strong className="tabular-nums text-[var(--text-primary)]">
                    {activeTrend.group.toLocaleString('vi-VN')}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                  <span>Săn đơn:</span>
                  <strong className="tabular-nums text-[var(--text-primary)]">
                    {activeTrend.solo.toLocaleString('vi-VN')}
                  </strong>
                </span>
              </div>

              <div className="segment-group">
                <button
                  type="button"
                  onClick={() => setChartType('line')}
                  className={`segment-btn ${chartType === 'line' ? 'active' : ''}`}
                  title="Biểu đồ đường kép"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Đường kép</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChartType('bar')}
                  className={`segment-btn ${chartType === 'bar' ? 'active' : ''}`}
                  title="Biểu đồ cột nhóm"
                >
                  <BarChart2 className="w-3.5 h-3.5" />
                  <span>Cột nhóm</span>
                </button>
              </div>
            </div>
          </div>

          <div className="p-4">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto block"
              role="img"
              aria-label="Biểu đồ biến động Săn đơn và Nhóm"
            >
              {/* Horizontal Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const tickVal = Math.round(niceMax * ratio);
                const y = getY(tickVal);
                return (
                  <g key={ratio}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="var(--border-color)"
                      strokeWidth="1"
                      strokeDasharray={ratio === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="10.5"
                      fill="var(--text-light)"
                      className="tabular-nums"
                    >
                      {tickVal}
                    </text>
                  </g>
                );
              })}

              {chartType === 'line' ? (
                <>
                  {/* Dual Line Chart */}
                  <polyline
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={groupPoints}
                  />
                  <polyline
                    fill="none"
                    stroke="#059669"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={soloPoints}
                  />

                  {trendData.map((d, idx) => {
                    const x = getLineX(idx);
                    const isActive = idx === safeHoverIdx;
                    const hitW = innerW / Math.max(1, trendData.length);

                    return (
                      <g
                        key={d.label}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        style={{ cursor: 'pointer' }}
                      >
                        <rect
                          x={x - hitW / 2}
                          y={padT}
                          width={hitW}
                          height={innerH}
                          fill="transparent"
                        />
                        {isActive && (
                          <line
                            x1={x}
                            y1={padT}
                            x2={x}
                            y2={padT + innerH}
                            stroke="var(--border-strong)"
                            strokeWidth="1"
                          />
                        )}
                        <circle
                          cx={x}
                          cy={getY(d.group)}
                          r={isActive ? 4.5 : 3}
                          fill={isActive ? '#2563eb' : 'var(--bg-card)'}
                          stroke="#2563eb"
                          strokeWidth="2"
                        />
                        <circle
                          cx={x}
                          cy={getY(d.solo)}
                          r={isActive ? 4.5 : 3}
                          fill={isActive ? '#059669' : 'var(--bg-card)'}
                          stroke="#059669"
                          strokeWidth="2"
                        />
                        <text
                          x={x}
                          y={chartH - 7}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight={isActive ? 600 : 400}
                          fill={isActive ? 'var(--text-primary)' : 'var(--text-light)'}
                          className="tabular-nums"
                        >
                          {d.label}
                        </text>
                      </g>
                    );
                  })}
                </>
              ) : (
                /* Grouped Bar Chart */
                trendData.map((d, idx) => {
                  const slotW = innerW / trendData.length;
                  const centerX = padL + slotW * idx + slotW / 2;
                  const barW = Math.min(22, slotW * 0.28);
                  const gap = 4;
                  const yGroup = getY(d.group);
                  const ySolo = getY(d.solo);
                  const hGroup = padT + innerH - yGroup;
                  const hSolo = padT + innerH - ySolo;
                  const isActive = idx === safeHoverIdx;

                  return (
                    <g
                      key={d.label}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      style={{ cursor: 'pointer' }}
                    >
                      <rect
                        x={centerX - barW - gap / 2}
                        y={yGroup}
                        width={barW}
                        height={Math.max(2, hGroup)}
                        rx="4"
                        fill="#2563eb"
                        opacity={isActive ? 1 : 0.8}
                      />
                      <rect
                        x={centerX + gap / 2}
                        y={ySolo}
                        width={barW}
                        height={Math.max(2, hSolo)}
                        rx="4"
                        fill="#059669"
                        opacity={isActive ? 1 : 0.8}
                      />
                      <text
                        x={centerX}
                        y={chartH - 7}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight={isActive ? 600 : 400}
                        fill={isActive ? 'var(--text-primary)' : 'var(--text-light)'}
                        className="tabular-nums"
                      >
                        {d.label}
                      </text>
                    </g>
                  );
                })
              )}
            </svg>
          </div>
        </div>

        {/* Phải (4 cột): Khung giờ cao điểm & Top 5 địa điểm (Progress bars) */}
        <div className="xl:col-span-4 surface-panel">
          <div className="panel-header">
            <h2 className="panel-title" style={{ fontSize: '14.5px' }}>
              Giờ cao điểm &amp; Top 5 địa điểm
            </h2>
          </div>

          <div className="p-4 space-y-5">
            {/* Khung giờ cao điểm */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Khung giờ cao điểm</span>
              </div>

              <div className="space-y-2.5">
                {PEAK_HOURS.map((slot) => (
                  <div key={slot.slot} className="space-y-1">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="font-medium text-[var(--text-primary)]">{slot.slot}</span>
                      <span className="text-[var(--text-muted)]">{slot.percent}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[var(--bg-hover)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all duration-300"
                        style={{ width: `${slot.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full h-px bg-[var(--border-subtle)]" />

            {/* Top 5 địa điểm (Progress bars) */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                <span>Top 5 địa điểm</span>
              </div>

              <div className="space-y-3">
                {topPlaces.map((place, idx) => (
                  <div key={place.name} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--text-primary)] truncate">
                        {idx + 1}. {place.name}
                      </span>
                      <span className="text-[var(--text-secondary)] font-semibold tabular-nums shrink-0">
                        {place.checkins.toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[var(--bg-hover)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${place.percent}%`,
                          backgroundColor: idx === 0 ? '#2563eb' : '#64748b',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          TẦNG 4: QUẢN LÝ VẬT PHẨM (GIỐNG TẦNG 2 — KHÔNG BORDER + LINE 50%)
          ================================================================= */}
      <section className="space-y-6 pt-1">
        {/* Đường line ngang 50% căn giữa phân tách xuống Tầng 4 */}
        <div className="w-1/2 mx-auto h-px bg-[var(--border-color)]" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Trái: Tổng vật phẩm (không border, đọc live từ Supabase) */}
          <div className="lg:col-span-4 py-1">
            <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Tổng vật phẩm
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-4xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                {statsLoaded ? itemStats.total : '—'}
              </span>
              <Link
                href="/items"
                className="inline-flex items-center gap-0.5 text-xs font-medium text-blue-600 hover:underline"
              >
                <span>Quản lý vật phẩm</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Đường line dọc 50% */}
          <div className="hidden lg:flex lg:col-span-1 justify-center items-center h-full">
            <div className="w-px h-12 bg-[var(--border-color)]" />
          </div>

          {/* Phải: 4 độ hiếm (Thường: Bạc / Hiếm: Tím / Sử thi: Hồng / Huyền thoại: Đỏ) */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: '#94a3b8' }} />
                <span>Thường</span>
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums" style={{ color: '#475569' }}>
                {statsLoaded ? itemStats.common : '—'}
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: '#9333ea' }} />
                <span>Hiếm</span>
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums" style={{ color: '#7e22ce' }}>
                {statsLoaded ? itemStats.rare : '—'}
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: '#ec4899' }} />
                <span>Sử thi</span>
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums" style={{ color: '#db2777' }}>
                {statsLoaded ? itemStats.epic : '—'}
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: '#ef4444' }} />
                <span>Huyền thoại</span>
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums" style={{ color: '#dc2626' }}>
                {statsLoaded ? itemStats.legendary : '—'}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
