'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  RefreshCw,
  Edit3,
  Ban,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MapPin,
  Users,
  X,
  MoreHorizontal,
  Sparkles,
  RotateCcw,
  Loader2,
  ShieldAlert,
  Lock,
  Trash2,
} from 'lucide-react';
import type {
  ActivityCategoryRecord,
  ActivityGroupType,
  UserActivityRecord,
} from '../api/admin/activities/route';

type MainTab = 'user_activities' | 'categories';
type ActivityStatusFilter = 'all' | 'open' | 'full' | 'ongoing' | 'reported' | 'cancelled';

const EMOJI_PRESETS = ['🎁', '☕', '🏸', '⚽', '🏊', '🚶', '🚴', '🏃', '🏓', '🏀', '🎾', '🎲'];

const GROUP_TYPE_LABELS: Record<ActivityGroupType, string> = {
  treasure_hunt: 'Săn kho báu',
  coffee: 'Cà phê / Giao lưu',
  sport: 'Thể thao',
  walking: 'Đi bộ / Chạy bộ',
  board_game: 'Board game',
  other: 'Khác',
};

function slugifyCategory(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
}

function nowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ActivitiesManagementPage() {
  const [activeTab, setActiveTab] = useState<MainTab>('user_activities');
  const [categories, setCategories] = useState<ActivityCategoryRecord[]>([]);
  const [activities, setActivities] = useState<UserActivityRecord[]>([]);
  const [categoriesSource, setCategoriesSource] = useState<'supabase' | 'demo'>('demo');
  const [isLoading, setIsLoading] = useState(true);

  // Filters for User Activities tab
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<ActivityStatusFilter>('all');
  const [selectedActivityIds, setSelectedActivityIds] = useState<string[]>([]);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Slide-over Drawer for User Activity detail
  const [drawerActivityId, setDrawerActivityId] = useState<string | null>(null);

  // Forced Cancel Modal (Mandatory Reason)
  const [cancelTargets, setCancelTargets] = useState<UserActivityRecord[]>([]);
  const [cancelReason, setCancelReason] = useState('');

  // Permanent Delete Modal
  const [deleteTargets, setDeleteTargets] = useState<UserActivityRecord[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);

  // Add/Edit Category Modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ActivityCategoryRecord | null>(null);
  const [catForm, setCatForm] = useState<ActivityCategoryRecord>({
    id: '',
    name: '',
    icon: '⚽',
    groupType: 'sport',
    defaultMaxMembers: 4,
    defaultTitleTemplate: '',
    defaultLocationHint: '',
    isActive: true,
    sortOrder: 70,
  });

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await fetch('/api/admin/activities', { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data.categories)) setCategories(data.categories);
      if (Array.isArray(data.activities)) setActivities(data.activities);
      setCategoriesSource(data.categoriesSource === 'supabase' ? 'supabase' : 'demo');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    if (openMenuId) {
      window.addEventListener('click', closeMenu);
      return () => window.removeEventListener('click', closeMenu);
    }
  }, [openMenuId]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, ActivityCategoryRecord>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  // Dynamic Tier 2 Metrics
  const stats = useMemo(() => {
    const openOrLive = activities.filter(
      (a) => a.status === 'open' || a.status === 'full' || a.status === 'ongoing'
    );
    const liveCount = activities.filter((a) => a.status === 'ongoing').length;
    const reportedCount = activities.filter((a) => a.status === 'reported').length;

    const totalSlots = openOrLive.reduce((s, a) => s + a.maxMembers, 0);
    const filledSlots = openOrLive.reduce((s, a) => s + a.currentMembers, 0);
    const fillRate = totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 1000) / 10 : 0;

    // Most popular category
    const countsByCat = new Map<string, number>();
    activities.forEach((a) => {
      countsByCat.set(a.categoryId, (countsByCat.get(a.categoryId) || 0) + 1);
    });
    let topCatId = '';
    let topCatCount = 0;
    countsByCat.forEach((cnt, cid) => {
      if (cnt > topCatCount) {
        topCatCount = cnt;
        topCatId = cid;
      }
    });
    const topCat = categoryMap.get(topCatId);
    const topShare =
      activities.length > 0 ? Math.round((topCatCount / activities.length) * 100) : 0;

    return {
      activeActivities: openOrLive.length,
      liveCount,
      fillRate,
      reportedCount,
      topCategoryLabel: topCat ? `${topCat.icon} ${topCat.name}` : '—',
      topShare,
      countsByCat,
    };
  }, [activities, categoryMap]);

  const filteredActivities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      const matchCat = categoryFilter === 'all' || a.categoryId === categoryFilter;
      const matchStatus = statusFilter === 'all' || a.status === statusFilter;
      const matchSearch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.hostName.toLowerCase().includes(q) ||
        a.hostUsername.toLowerCase().includes(q) ||
        a.locationName.toLowerCase().includes(q);
      return matchCat && matchStatus && matchSearch;
    });
  }, [activities, categoryFilter, statusFilter, search]);

  const allFilteredSelected =
    filteredActivities.length > 0 &&
    filteredActivities.every((a) => selectedActivityIds.includes(a.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedActivityIds([]);
    } else {
      setSelectedActivityIds(filteredActivities.map((a) => a.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedActivityIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Category CRUD Handlers
  const openAddCategoryModal = () => {
    setEditingCategory(null);
    setCatForm({
      id: '',
      name: '',
      icon: '🏓',
      groupType: 'sport',
      defaultMaxMembers: 4,
      defaultTitleTemplate: '',
      defaultLocationHint: '',
      isActive: true,
      sortOrder: (categories.length + 1) * 10,
    });
    setIsCategoryModalOpen(true);
  };

  const openEditCategoryModal = (cat: ActivityCategoryRecord) => {
    setEditingCategory(cat);
    setCatForm({ ...cat });
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    const cleanId = (catForm.id.trim() || slugifyCategory(catForm.name)).toLowerCase();
    if (!cleanId) return;

    const payload: ActivityCategoryRecord = {
      ...catForm,
      id: cleanId,
      name: catForm.name.trim(),
      defaultTitleTemplate:
        catForm.defaultTitleTemplate.trim() || `Giao lưu ${catForm.name.trim()}`,
      defaultLocationHint:
        catForm.defaultLocationHint.trim() || 'Địa điểm công cộng khu vực',
    };

    if (editingCategory) {
      setCategories((prev) => prev.map((c) => (c.id === editingCategory.id ? payload : c)));
      setIsCategoryModalOpen(false);
      const res = await fetch('/api/admin/activities', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'category', data: payload }),
      });
      showToast(
        res.ok
          ? `Đã cập nhật bộ môn "${payload.name}" trên Supabase`
          : `Đã cập nhật bộ môn "${payload.name}" trên giao diện`
      );
    } else {
      setCategories((prev) => [...prev.filter((c) => c.id !== payload.id), payload]);
      setIsCategoryModalOpen(false);
      const res = await fetch('/api/admin/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'category', data: payload }),
      });
      showToast(
        res.ok
          ? `Đã thêm bộ môn "${payload.name}" vào hệ thống Supabase`
          : `Đã thêm bộ môn "${payload.name}" vào danh mục cho phép`
      );
    }
  };

  const handleToggleCategoryActive = async (cat: ActivityCategoryRecord) => {
    const nextActive = !cat.isActive;
    setCategories((prev) =>
      prev.map((c) => (c.id === cat.id ? { ...c, isActive: nextActive } : c))
    );
    await fetch('/api/admin/activities', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource: 'category', data: { id: cat.id, isActive: nextActive } }),
    });
    showToast(
      nextActive
        ? `Đã mở lại "${cat.name}" — người dùng có thể tạo hoạt động này`
        : `Đã khóa "${cat.name}" — kèo cũ vẫn chạy, app chặn tạo mới`
    );
  };

  // Activity Moderation Handlers
  const handleCloseRecruiting = async (targets: UserActivityRecord[]) => {
    const ids = new Set(targets.map((t) => t.id));
    const stamp = nowStamp();
    setActivities((prev) =>
      prev.map((a) =>
        ids.has(a.id)
          ? {
              ...a,
              status: 'full',
              auditLogs: [
                {
                  id: `al_${Date.now()}_${a.id}`,
                  action: 'Đóng tuyển sớm',
                  reason: 'Quản trị viên đóng tuyển thành viên mới',
                  actor: 'Nguyễn Văn Thơm',
                  time: stamp,
                },
                ...a.auditLogs,
              ],
            }
          : a
      )
    );
    for (const t of targets) {
      await fetch('/api/admin/activities', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'activity', data: { id: t.id, status: 'full' } }),
      });
    }
    setSelectedActivityIds([]);
    showToast(`Đã đóng tuyển ${targets.length} hoạt động.`);
  };

  const handleReopenActivity = async (act: UserActivityRecord) => {
    const stamp = nowStamp();
    setActivities((prev) =>
      prev.map((a) =>
        a.id === act.id
          ? {
              ...a,
              status: 'open',
              cancelReason: undefined,
              auditLogs: [
                {
                  id: `al_${Date.now()}`,
                  action: 'Mở lại hoạt động',
                  reason: 'Quản trị viên khôi phục trạng thái đang tuyển',
                  actor: 'Nguyễn Văn Thơm',
                  time: stamp,
                },
                ...a.auditLogs,
              ],
            }
          : a
      )
    );
    await fetch('/api/admin/activities', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource: 'activity', data: { id: act.id, status: 'open', cancelReason: '' } }),
    });
    showToast(`Đã mở lại hoạt động "${act.title}".`);
  };

  const handleConfirmForceCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cancelTargets.length === 0 || !cancelReason.trim()) return;
    const ids = new Set(cancelTargets.map((t) => t.id));
    const stamp = nowStamp();
    const reason = cancelReason.trim();

    setActivities((prev) =>
      prev.map((a) =>
        ids.has(a.id)
          ? {
              ...a,
              status: 'cancelled',
              cancelReason: reason,
              auditLogs: [
                {
                  id: `al_${Date.now()}_${a.id}`,
                  action: 'Hủy hoạt động bắt buộc',
                  reason,
                  actor: 'Nguyễn Văn Thơm',
                  time: stamp,
                },
                ...a.auditLogs,
              ],
            }
          : a
      )
    );

    for (const t of cancelTargets) {
      await fetch('/api/admin/activities', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resource: 'activity',
          data: { id: t.id, status: 'cancelled', cancelReason: reason },
        }),
      });
    }

    showToast(`Đã hủy bắt buộc ${cancelTargets.length} hoạt động và lưu Nhật ký kiểm toán.`);
    setCancelTargets([]);
    setCancelReason('');
    setSelectedActivityIds([]);
  };

  const handleConfirmDeleteActivities = async () => {
    if (deleteTargets.length === 0 || isDeleting) return;
    setIsDeleting(true);
    const idsToDelete = deleteTargets.map((t) => t.id);
    const idSet = new Set(idsToDelete);

    try {
      const res = await fetch('/api/admin/activities', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: idsToDelete }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || data.synced === false) {
        showToast(
          data.error ||
            'Chưa xóa được trên Supabase. Hãy kiểm tra SUPABASE_SERVICE_ROLE_KEY trong .env.local.'
        );
        return;
      }

      setActivities((prev) => prev.filter((a) => !idSet.has(a.id)));
      setSelectedActivityIds((prev) => prev.filter((id) => !idSet.has(id)));
      if (drawerActivityId && idSet.has(drawerActivityId)) {
        setDrawerActivityId(null);
      }
      setDeleteTargets([]);
      showToast(`Đã xóa vĩnh viễn ${idsToDelete.length} hoạt động khỏi Supabase.`);
    } catch (err) {
      showToast(
        `Lỗi kết nối khi xóa hoạt động: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['Ma', 'Ten hoat dong', 'Bo mon', 'Host', 'Dia diem', 'Gio hen', 'Si so', 'Trang thai'],
      ...filteredActivities.map((a) => [
        a.id,
        a.title,
        categoryMap.get(a.categoryId)?.name || a.categoryId,
        a.hostName,
        a.locationName,
        a.startsAt,
        `${a.currentMembers}/${a.maxMembers}`,
        a.status,
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'inreallife-hoat-dong.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderActivityStatus = (status: UserActivityRecord['status']) => {
    switch (status) {
      case 'ongoing':
        return (
          <span className="status-badge-approved">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
            Đang diễn ra
          </span>
        );
      case 'open':
        return (
          <span
            className="inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-semibold border"
            style={{
              backgroundColor: 'var(--brand-blue-soft)',
              color: 'var(--brand-blue)',
              borderColor: 'var(--sidebar-active-border)',
            }}
          >
            Đang tuyển
          </span>
        );
      case 'full':
        return <span className="item-id-badge">Đã đủ</span>;
      case 'reported':
        return (
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold border"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              color: 'var(--status-danger)',
              borderColor: 'var(--status-danger-border)',
            }}
          >
            <AlertTriangle className="w-3 h-3" />
            Bị báo cáo
          </span>
        );
      case 'cancelled':
        return (
          <span className="item-id-badge" style={{ color: 'var(--text-muted)' }}>
            Đã hủy
          </span>
        );
      default:
        return <span className="status-badge-approved">Hoàn thành</span>;
    }
  };

  const drawerActivity = useMemo(
    () => activities.find((a) => a.id === drawerActivityId) || null,
    [activities, drawerActivityId]
  );

  const selectedRecords = activities.filter((a) => selectedActivityIds.includes(a.id));

  return (
    <div className="page-container" style={{ gap: '20px' }}>
      {/* Toast */}
      {toast && (
        <div
          className="fixed bottom-5 right-5 z-50 px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-center gap-2"
          style={{
            backgroundColor: 'var(--text-primary)',
            color: 'var(--bg-card)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* =================================================================
          TẦNG 1: TIÊU ĐỀ + CHUYỂN 2 TAB + NÚT HÀNH ĐỘNG + LINE 100%
          ================================================================= */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="page-title">Quản lý hoạt động</h1>

            <div className="segment-group" role="tablist">
              <button
                type="button"
                onClick={() => setActiveTab('user_activities')}
                className={`segment-btn tabular-nums ${
                  activeTab === 'user_activities' ? 'active' : ''
                }`}
              >
                Hoạt động người dùng ({activities.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('categories')}
                className={`segment-btn tabular-nums ${
                  activeTab === 'categories' ? 'active' : ''
                }`}
              >
                Danh mục cho phép ({categories.filter((c) => c.isActive).length}/{categories.length})
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => loadData()}
              className="btn-secondary"
              title="Đồng bộ lại dữ liệu"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>

            {activeTab === 'user_activities' ? (
              <button type="button" onClick={handleExportCsv} className="btn-secondary">
                <Download className="w-3.5 h-3.5" />
                <span>Xuất CSV</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={openAddCategoryModal}
              className="btn-primary"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm loại hoạt động</span>
            </button>
          </div>
        </div>

        <div className="w-full h-px bg-[var(--border-color)]" />
      </div>

      {/* =================================================================
          TẦNG 2: THỐNG KÊ HOẠT ĐỘNG PHẲNG KHÔNG BORDER + LINE 50% CĂN GIỮA
          ================================================================= */}
      <section className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 py-1">
            <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Hoạt động đang mở
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-4xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                {stats.activeActivities}
              </span>
            </div>
          </div>

          <div className="hidden lg:flex lg:col-span-1 justify-center items-center h-full">
            <div className="w-px h-12 bg-[var(--border-color)]" />
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                <span>Đang diễn ra</span>
              </div>
              <div className="mt-1 text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {stats.liveCount}
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)]">Tỷ lệ đủ người</div>
              <div className="mt-1 text-2xl font-bold text-blue-600 tabular-nums">
                {stats.fillRate}%
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveTab('user_activities');
                setStatusFilter('reported');
              }}
              className="text-left group"
              title="Bấm để lọc các hoạt động bị báo cáo"
            >
              <div className="text-xs text-[var(--text-muted)] group-hover:text-red-600 transition-colors">
                Bị báo cáo
              </div>
              <div className="mt-1 text-2xl font-bold text-red-600 tabular-nums">
                {stats.reportedCount}
              </div>
            </button>

            <div>
              <div className="text-xs text-[var(--text-muted)]">Môn sôi nổi nhất</div>
              <div className="mt-1 text-base font-bold text-[var(--text-primary)] truncate">
                {stats.topCategoryLabel}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {stats.topShare}% tổng kèo
              </div>
            </div>
          </div>
        </div>

        <div className="w-1/2 mx-auto h-px bg-[var(--border-color)]" />
      </section>

      {/* =================================================================
          TẦNG 3: NỘI DUNG 2 TAB (HOẠT ĐỘNG NGƯỜI DÙNG | DANH MỤC CHO PHÉP)
          ================================================================= */}
      {isLoading ? (
        <div className="placeholder-card">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600 mb-2" />
          <span className="text-xs text-[var(--text-muted)]">Đang tải dữ liệu hoạt động...</span>
        </div>
      ) : activeTab === 'categories' ? (
        /* TAB 2: DANH MỤC HỆ THỐNG CHO PHÉP (activity_categories) */
        <div className="surface-panel">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <h2 className="panel-title">Danh mục hoạt động được phép tạo</h2>
              {categoriesSource !== 'supabase' && (
                <span className="item-id-badge">Sẵn sàng đồng bộ Migration 049</span>
              )}
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              Gạt tắt bộ môn để chặn người dùng tạo mới từ app Flutter
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-page)] text-[11.5px] font-semibold text-[var(--text-muted)]">
                  <th className="py-2.5 pl-4 pr-3">Bộ môn</th>
                  <th className="py-2.5 px-3">Mã hệ thống</th>
                  <th className="py-2.5 px-3">Nhóm gốc</th>
                  <th className="py-2.5 px-3">Sĩ số mặc định</th>
                  <th className="py-2.5 px-3">Lượt sử dụng</th>
                  <th className="py-2.5 px-3">Cho phép tạo</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Sửa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[13px]">
                {categories.map((cat) => {
                  const usage = stats.countsByCat.get(cat.id) || 0;
                  const share =
                    activities.length > 0 ? Math.round((usage / activities.length) * 100) : 0;

                  return (
                    <tr
                      key={cat.id}
                      className="hover:bg-[var(--bg-hover)] transition-colors"
                      style={{ opacity: cat.isActive ? 1 : 0.55 }}
                    >
                      <td className="py-3 pl-4 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-md bg-[var(--bg-page)] border border-[var(--border-color)] flex items-center justify-center text-base shrink-0">
                            {cat.icon}
                          </span>
                          <div>
                            <div className="font-semibold text-[var(--text-primary)]">
                              {cat.name}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] truncate max-w-[240px]">
                              {cat.defaultLocationHint}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="item-id-badge">{cat.id}</span>
                      </td>

                      <td className="py-3 px-3 text-xs text-[var(--text-secondary)]">
                        {GROUP_TYPE_LABELS[cat.groupType]}
                      </td>

                      <td className="py-3 px-3 text-xs font-medium tabular-nums text-[var(--text-primary)]">
                        {cat.defaultMaxMembers} người
                      </td>

                      <td className="py-3 px-3 min-w-[140px]">
                        <div className="flex items-center justify-between text-xs tabular-nums mb-1">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {usage} kèo
                          </span>
                          <span className="text-[var(--text-muted)]">{share}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[var(--bg-hover)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-600"
                            style={{ width: `${Math.max(share, usage > 0 ? 8 : 0)}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleCategoryActive(cat)}
                            style={{
                              width: '34px',
                              height: '19px',
                              borderRadius: '9999px',
                              backgroundColor: cat.isActive ? '#2563eb' : '#cbd5e1',
                              position: 'relative',
                              cursor: 'pointer',
                              transition: 'background-color 0.2s ease',
                              border: 'none',
                            }}
                            title={cat.isActive ? 'Đang bật (Bấm để khóa)' : 'Đang khóa (Bấm để bật)'}
                          >
                            <span
                              style={{
                                display: 'block',
                                width: '15px',
                                height: '15px',
                                borderRadius: '50%',
                                backgroundColor: '#ffffff',
                                position: 'absolute',
                                top: '2px',
                                left: cat.isActive ? '17px' : '2px',
                                transition: 'left 0.2s ease',
                              }}
                            />
                          </button>
                          <span className="text-xs font-medium text-[var(--text-secondary)]">
                            {cat.isActive ? 'Đang bật' : 'Đã khóa'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 pl-3 pr-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEditCategoryModal(cat)}
                          className="btn-icon-subtle"
                          title="Chỉnh sửa bộ môn"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* TAB 1: HOẠT ĐỘNG NGƯỜI DÙNG ĐÃ TẠO */
        <div className="surface-panel">
          {/* Toolbar: Status Tabs + Category Dropdown + Search */}
          <div className="p-3.5 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3">
            <div className="segment-group" role="tablist">
              {(
                [
                  { id: 'all', label: `Tất cả (${activities.length})` },
                  { id: 'open', label: `Đang tuyển (${activities.filter((a) => a.status === 'open').length})` },
                  { id: 'ongoing', label: `Live (${activities.filter((a) => a.status === 'ongoing').length})` },
                  { id: 'reported', label: `Bị báo cáo (${stats.reportedCount})` },
                  { id: 'cancelled', label: `Đã hủy (${activities.filter((a) => a.status === 'cancelled').length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`segment-btn tabular-nums ${
                    statusFilter === tab.id
                      ? tab.id === 'reported'
                        ? 'active-danger'
                        : 'active'
                      : ''
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="filter-select"
                style={{ padding: '6px 10px' }}
              >
                <option value="all">Tất cả bộ môn</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>

              <div className="relative w-60">
                <Search className="filter-input-icon" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm tên kèo, Host, địa điểm..."
                  className="filter-input"
                />
              </div>
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedActivityIds.length > 0 && (
            <div
              className="px-4 py-2.5 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-xs"
              style={{ backgroundColor: 'var(--brand-blue-soft)' }}
            >
              <span className="font-semibold text-blue-700 dark:text-blue-300 tabular-nums">
                Đã chọn {selectedActivityIds.length} hoạt động
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCloseRecruiting(selectedRecords)}
                  className="triage-mini-btn"
                >
                  <Clock className="w-3 h-3" />
                  <span>Đóng tuyển</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCancelTargets(selectedRecords);
                    setCancelReason('');
                  }}
                  className="triage-mini-btn danger"
                >
                  <Ban className="w-3 h-3" />
                  <span>Hủy bắt buộc</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTargets(selectedRecords)}
                  className="triage-mini-btn danger"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Xóa vĩnh viễn</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedActivityIds([])}
                  className="text-[11.5px] text-[var(--text-muted)] ml-1"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>
          )}

          {/* Activities Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-page)] text-[11.5px] font-semibold text-[var(--text-muted)]">
                  <th className="py-2.5 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      className="cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3">Hoạt động &amp; Bộ môn</th>
                  <th className="py-2.5 px-3">Người tạo (Host)</th>
                  <th className="py-2.5 px-3">Địa điểm &amp; Giờ hẹn</th>
                  <th className="py-2.5 px-3">Sĩ số</th>
                  <th className="py-2.5 px-3">Điều kiện</th>
                  <th className="py-2.5 px-3">Trạng thái</th>
                  <th className="py-2.5 pl-3 pr-4 text-right w-16">...</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[13px]">
                {filteredActivities.map((act) => {
                  const cat = categoryMap.get(act.categoryId);
                  const isChecked = selectedActivityIds.includes(act.id);
                  const pct = Math.min(100, Math.round((act.currentMembers / act.maxMembers) * 100));

                  return (
                    <tr
                      key={act.id}
                      onClick={() => setDrawerActivityId(act.id)}
                      className={`cursor-pointer transition-colors ${
                        isChecked ? 'bg-[var(--brand-blue-soft)]' : 'hover:bg-[var(--bg-hover)]'
                      }`}
                      style={{ opacity: act.status === 'cancelled' ? 0.6 : 1 }}
                    >
                      <td
                        className="py-3 pl-4 pr-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(act.id)}
                          className="cursor-pointer"
                        />
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-semibold text-[var(--text-primary)] leading-snug">
                          {act.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                          <span>
                            {cat ? `${cat.icon} ${cat.name}` : act.categoryId}
                          </span>
                          <span>·</span>
                          <span className="font-mono">
                            {act.shortId || act.id.slice(0, 8).toUpperCase()}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-medium text-[var(--text-primary)] text-[12.5px]">
                          {act.hostName}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          @{act.hostUsername}
                        </div>
                      </td>

                      <td className="py-3 px-3 max-w-[230px]">
                        <div className="text-xs text-[var(--text-primary)] truncate flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[var(--text-light)] shrink-0" />
                          <span className="truncate">{act.locationName}</span>
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] tabular-nums mt-0.5">
                          {act.startsAt}
                        </div>
                      </td>

                      <td className="py-3 px-3 min-w-[92px]">
                        <div className="text-xs font-semibold tabular-nums text-[var(--text-primary)] mb-1">
                          {act.currentMembers}/{act.maxMembers}
                        </div>
                        <div className="w-16 h-1.5 rounded-full bg-[var(--bg-hover)] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: pct >= 100 ? '#059669' : '#2563eb',
                            }}
                          />
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-[11px] text-[var(--text-secondary)]">
                        <div>
                          {act.targetGender === 'female_only'
                            ? 'Chỉ nữ'
                            : act.targetGender === 'male_only'
                            ? 'Chỉ nam'
                            : 'Nam & Nữ'}
                        </div>
                        <div className="text-[var(--text-muted)]">
                          {act.joinPolicy === 'friends_only' ? 'Chỉ bạn bè' : 'Mọi người'}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {renderActivityStatus(act.status)}
                      </td>

                      <td
                        className="py-3 pl-3 pr-4 text-right relative"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((cur) => (cur === act.id ? null : act.id))
                          }
                          className="btn-icon-subtle"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {openMenuId === act.id && (
                          <div
                            className="header-dropdown text-left"
                            style={{ width: '190px', right: '16px', top: '42px' }}
                          >
                            <div className="dropdown-menu-list">
                              <button
                                type="button"
                                onClick={() => {
                                  setDrawerActivityId(act.id);
                                  setOpenMenuId(null);
                                }}
                                className="dropdown-menu-item"
                              >
                                <Users className="w-3.5 h-3.5" />
                                <span>Xem chi tiết &amp; đội</span>
                              </button>

                              {act.status !== 'cancelled' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleCloseRecruiting([act]);
                                      setOpenMenuId(null);
                                    }}
                                    className="dropdown-menu-item"
                                  >
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>Đóng tuyển sớm</span>
                                  </button>
                                  <div className="dropdown-divider" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCancelTargets([act]);
                                      setCancelReason('');
                                      setOpenMenuId(null);
                                    }}
                                    className="dropdown-menu-item logout-item"
                                  >
                                    <Ban className="w-3.5 h-3.5 text-red-600" />
                                    <span>Hủy bắt buộc...</span>
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleReopenActivity(act);
                                    setOpenMenuId(null);
                                  }}
                                  className="dropdown-menu-item"
                                >
                                  <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Mở lại hoạt động</span>
                                </button>
                              )}
                              <div className="dropdown-divider" />
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteTargets([act]);
                                  setOpenMenuId(null);
                                }}
                                className="dropdown-menu-item logout-item"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-600" />
                                <span>Xóa vĩnh viễn</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {filteredActivities.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center text-xs text-[var(--text-muted)]"
                    >
                      Không có hoạt động nào khớp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================
          MODAL 1: THÊM / SỬA LOẠI HOẠT ĐỘNG CHO PHÉP (activity_categories)
          ================================================================= */}
      {isCategoryModalOpen && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2 className="modal-title">
                <span>
                  {editingCategory ? 'Chỉnh sửa loại hoạt động' : 'Thêm loại hoạt động mới'}
                </span>
              </h2>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="btn-icon-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory}>
              <div className="modal-body">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="form-label">Tên bộ môn / hoạt động</label>
                    <input
                      type="text"
                      required
                      value={catForm.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCatForm((prev) => ({
                          ...prev,
                          name: val,
                          id: editingCategory ? prev.id : slugifyCategory(val),
                        }));
                      }}
                      className="form-input"
                      placeholder="VD: Pickleball, Đạp xe..."
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Mã hệ thống (slug)</label>
                    <input
                      type="text"
                      required
                      disabled={Boolean(editingCategory)}
                      value={catForm.id}
                      onChange={(e) => setCatForm({ ...catForm, id: e.target.value })}
                      className="form-input font-mono"
                      placeholder="vd: pickleball"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Biểu tượng (Icon)</label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {EMOJI_PRESETS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setCatForm({ ...catForm, icon: em })}
                        className="w-8 h-8 rounded-md border text-base flex items-center justify-center transition-colors"
                        style={{
                          borderColor:
                            catForm.icon === em ? 'var(--brand-blue)' : 'var(--border-color)',
                          backgroundColor:
                            catForm.icon === em ? 'var(--brand-blue-soft)' : 'var(--bg-page)',
                        }}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="form-label">Nhóm gốc (group_type)</label>
                    <select
                      value={catForm.groupType}
                      onChange={(e) =>
                        setCatForm({ ...catForm, groupType: e.target.value as ActivityGroupType })
                      }
                      className="form-select"
                    >
                      <option value="sport">Thể thao (sport)</option>
                      <option value="treasure_hunt">Săn kho báu (treasure_hunt)</option>
                      <option value="coffee">Cà phê (coffee)</option>
                      <option value="walking">Đi bộ / Chạy bộ (walking)</option>
                      <option value="board_game">Board game (board_game)</option>
                      <option value="other">Khác (other)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Sĩ số mặc định</label>
                    <input
                      type="number"
                      min={2}
                      max={30}
                      required
                      value={catForm.defaultMaxMembers}
                      onChange={(e) =>
                        setCatForm({ ...catForm, defaultMaxMembers: Number(e.target.value) })
                      }
                      className="form-input tabular-nums"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Mẫu tiêu đề gợi ý trên app</label>
                  <input
                    type="text"
                    value={catForm.defaultTitleTemplate}
                    onChange={(e) =>
                      setCatForm({ ...catForm, defaultTitleTemplate: e.target.value })
                    }
                    className="form-input"
                    placeholder="VD: Giao lưu Pickleball cuối tuần"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Gợi ý địa điểm</label>
                  <input
                    type="text"
                    value={catForm.defaultLocationHint}
                    onChange={(e) =>
                      setCatForm({ ...catForm, defaultLocationHint: e.target.value })
                    }
                    className="form-input"
                    placeholder="VD: Cụm sân Pickleball Quận 2, TP.HCM"
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="btn-secondary"
                >
                  Hủy
                </button>
                <button type="submit" className="btn-primary">
                  {editingCategory ? 'Lưu thay đổi' : 'Thêm vào hệ thống'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================
          MODAL 2: HỦY HOẠT ĐỘNG BẮT BUỘC (BẮT BUỘC NHẬP LÝ DO)
          ================================================================= */}
      {cancelTargets.length > 0 && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2 className="modal-title">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                <span>Hủy hoạt động bắt buộc ({cancelTargets.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => setCancelTargets([])}
                className="btn-icon-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmForceCancel}>
              <div className="modal-body">
                <div className="p-2.5 rounded-lg bg-[var(--bg-page)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
                  Hoạt động bị hủy:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {cancelTargets.map((t) => t.title).join(', ')}
                  </strong>
                </div>

                <div className="form-group">
                  <label className="form-label">Lý do hủy (Bắt buộc lưu Audit Log &amp; báo thành viên)</label>
                  <textarea
                    rows={3}
                    required
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="form-textarea"
                    placeholder="VD: Host bùng hẹn No-show, địa điểm không đảm bảo an toàn hoặc nội dung spam..."
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setCancelTargets([])}
                  className="btn-secondary"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={!cancelReason.trim()}
                  className="btn-danger-outline disabled:opacity-45"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Xác nhận hủy bắt buộc</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================
          MODAL 3: XÁC NHẬN XÓA VĨNH VIỄN HOẠT ĐỘNG (DELETE SUPABASE)
          ================================================================= */}
      {deleteTargets.length > 0 && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2 className="modal-title">
                <Trash2 className="w-4 h-4 text-red-600" />
                <span>Xóa vĩnh viễn hoạt động ({deleteTargets.length})</span>
              </h2>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTargets([])}
                className="btn-icon-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="modal-body space-y-3">
              <div
                className="p-3 rounded-lg border text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  borderColor: 'var(--status-danger-border)',
                  color: 'var(--status-danger)',
                }}
              >
                <strong>Cảnh báo:</strong> Thao tác này sẽ xóa vĩnh viễn hoạt động khỏi cơ sở dữ liệu
                Supabase (bao gồm cả đội nhóm và danh sách tham gia liên quan) và không thể khôi phục.
              </div>

              <div className="p-2.5 rounded-lg bg-[var(--bg-page)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
                Danh sách sẽ xóa:{' '}
                <strong className="text-[var(--text-primary)]">
                  {deleteTargets.map((t) => t.title).join(', ')}
                </strong>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTargets([])}
                className="btn-secondary"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDeleteActivities}
                className="btn-danger-outline disabled:opacity-45"
              >
                {isDeleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>{isDeleting ? 'Đang xóa...' : 'Xác nhận xóa vĩnh viễn'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          SLIDE-OVER DRAWER: CHI TIẾT HOẠT ĐỘNG + THÀNH VIÊN + AUDIT LOG
          ================================================================= */}
      {drawerActivity && (
        <>
          <div
            className="drawer-backdrop"
            onClick={() => setDrawerActivityId(null)}
            aria-hidden="true"
          />
          <aside className="drawer-panel" role="dialog" aria-label="Chi tiết hoạt động">
            <div className="drawer-header">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="item-id-badge">
                    {drawerActivity.shortId || drawerActivity.id.slice(0, 8).toUpperCase()}
                  </span>
                  {renderActivityStatus(drawerActivity.status)}
                </div>
                <h3 className="text-[15px] font-semibold text-[var(--text-primary)] mt-1.5 truncate">
                  {drawerActivity.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerActivityId(null)}
                className="btn-icon-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="drawer-body">
              <div className="p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-page)] space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Bộ môn</span>
                  <strong className="text-[var(--text-primary)]">
                    {categoryMap.get(drawerActivity.categoryId)
                      ? `${categoryMap.get(drawerActivity.categoryId)?.icon} ${categoryMap.get(drawerActivity.categoryId)?.name}`
                      : drawerActivity.categoryId}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Host</span>
                  <strong className="text-[var(--text-primary)]">
                    {drawerActivity.hostName} (@{drawerActivity.hostUsername})
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Địa điểm</span>
                  <span className="text-right text-[var(--text-primary)]">
                    {drawerActivity.locationName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Thời gian</span>
                  <span className="tabular-nums text-[var(--text-primary)]">
                    {drawerActivity.startsAt}
                  </span>
                </div>
              </div>

              {(drawerActivity.reportReason || drawerActivity.cancelReason) && (
                <div
                  className="p-3 rounded-lg border text-xs space-y-1"
                  style={{
                    backgroundColor: 'var(--status-danger-bg)',
                    borderColor: 'var(--status-danger-border)',
                    color: 'var(--status-danger)',
                  }}
                >
                  <div className="font-semibold">
                    {drawerActivity.cancelReason ? 'Lý do hủy bắt buộc:' : 'Nội dung báo cáo vi phạm:'}
                  </div>
                  <div>{drawerActivity.cancelReason || drawerActivity.reportReason}</div>
                </div>
              )}

              {/* Members Check-in List */}
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                  Thành viên ({drawerActivity.currentMembers}/{drawerActivity.maxMembers})
                </h4>
                <div className="border border-[var(--border-color)] rounded-lg divide-y divide-[var(--border-subtle)] overflow-hidden">
                  {drawerActivity.members.map((m, idx) => (
                    <div
                      key={idx}
                      className="px-3 py-2 bg-[var(--bg-card)] flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        {m.name}
                        {m.role === 'host' && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.2 rounded bg-blue-600/10 text-blue-600 font-semibold">
                            Host
                          </span>
                        )}
                      </span>
                      <span
                        className="text-[11px] font-medium inline-flex items-center gap-1"
                        style={{
                          color: m.checkedIn ? 'var(--status-success)' : 'var(--text-muted)',
                        }}
                      >
                        {m.checkedIn ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Đã check-in
                          </>
                        ) : (
                          'Chưa check-in'
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit Log */}
              {drawerActivity.auditLogs.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                    Nhật ký xử lý (Audit Log)
                  </h4>
                  <div className="border border-[var(--border-color)] rounded-lg divide-y divide-[var(--border-subtle)] overflow-hidden">
                    {drawerActivity.auditLogs.map((log) => (
                      <div key={log.id} className="p-2.5 bg-[var(--bg-card)] text-xs space-y-0.5">
                        <div className="flex justify-between gap-2">
                          <strong className="text-[var(--text-primary)]">{log.action}</strong>
                          <span className="text-[10.5px] text-[var(--text-light)] tabular-nums">
                            {log.time}
                          </span>
                        </div>
                        <p className="text-[var(--text-secondary)]">{log.reason}</p>
                        <div className="text-[10.5px] text-[var(--text-muted)]">
                          Bởi: {log.actor}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="drawer-footer">
              {drawerActivity.status !== 'cancelled' ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleCloseRecruiting([drawerActivity])}
                    className="btn-secondary"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Đóng tuyển</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCancelTargets([drawerActivity]);
                      setCancelReason('');
                    }}
                    className="btn-danger-outline"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Hủy bắt buộc</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => handleReopenActivity(drawerActivity)}
                  className="btn-primary"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Mở lại hoạt động</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setDeleteTargets([drawerActivity])}
                className="btn-danger-outline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
