'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Download,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Ban,
  Trash2,
  RotateCcw,
  MoreHorizontal,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  X,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Sparkles,
  UserX,
  History,
  Loader2,
} from 'lucide-react';
import type { AccountRecord } from '../api/admin/accounts/route';

type StatusFilter = 'all' | 'active' | 'warned' | 'banned' | 'soft_deleted';
type SortKey = 'createdAt_desc' | 'level_desc' | 'level_asc' | 'strikes_desc';
type BanTier = 'warn' | 'ban_24h' | 'ban_7d' | 'ban_30d' | 'perm_ban';

const BAN_REASON_PRESETS = [
  'Giả lập GPS / Mock Location khi mở rương',
  'Bùng hẹn meetup (No-show) nhiều lần',
  'Spam hoặc quấy rối trong phòng chat',
  'Gian lận quét mã QR / khai thác lỗi hệ thống',
  'Vi phạm quy tắc cộng đồng (Lý do khác)',
];

function getLevelTierColor(level: number) {
  if (level >= 51) return { color: '#d97706', bg: 'var(--status-warning-bg)', border: 'var(--status-warning-border)', label: 'Khảo Cổ' };
  if (level >= 41) return { color: '#7c3aed', bg: 'rgba(124, 58, 237, 0.1)', border: 'rgba(124, 58, 237, 0.25)', label: 'Bạch Kim' };
  if (level >= 31) return { color: '#ca8a04', bg: 'rgba(234, 179, 8, 0.12)', border: 'rgba(234, 179, 8, 0.28)', label: 'Vàng' };
  if (level >= 21) return { color: '#2563eb', bg: 'var(--brand-blue-soft)', border: 'var(--sidebar-active-border)', label: 'Bạc' };
  if (level >= 11) return { color: '#059669', bg: 'var(--status-success-bg)', border: 'var(--status-success-border)', label: 'Đồng' };
  return { color: 'var(--text-secondary)', bg: 'var(--bg-page)', border: 'var(--border-color)', label: 'Tập Sự' };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function formatDateVi(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function nowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function futureDate(days: number): string {
  const d = new Date(Date.now() + days * 86400000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [dataSource, setDataSource] = useState<'supabase' | 'supabase_profiles' | 'auth_required'>('supabase');
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('createdAt_desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [drawerAccountId, setDrawerAccountId] = useState<string | null>(null);

  // Strict Ban Modal State
  const [banTargets, setBanTargets] = useState<AccountRecord[]>([]);
  const [banTier, setBanTier] = useState<BanTier>('ban_7d');
  const [banCategory, setBanCategory] = useState(BAN_REASON_PRESETS[0]);
  const [banNote, setBanNote] = useState('');

  // Strict 2-Step Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<AccountRecord | null>(null);
  const [deleteMode, setDeleteMode] = useState<'soft' | 'hard'>('soft');
  const [deleteReason, setDeleteReason] = useState('');
  const [confirmEmailInput, setConfirmEmailInput] = useState('');

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAccounts = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await fetch('/api/admin/accounts', { cache: 'no-store' });
      const data = await res.json();
      setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
      setDataSource(
        data.source === 'supabase' || data.source === 'supabase_profiles'
          ? data.source
          : 'auth_required'
      );
      setApiNotice(data.error || data.note || null);
    } catch (err) {
      setApiNotice(
        `Không thể kết nối API tài khoản: ${err instanceof Error ? err.message : String(err)}`
      );
      setDataSource('auth_required');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  // Close row dropdown on outside click
  useEffect(() => {
    const handleClick = () => setOpenMenuId(null);
    if (openMenuId) {
      window.addEventListener('click', handleClick);
      return () => window.removeEventListener('click', handleClick);
    }
  }, [openMenuId]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = accounts.filter((acc) => {
      const matchQuery =
        !q ||
        acc.displayName.toLowerCase().includes(q) ||
        acc.username.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.phone.toLowerCase().includes(q);
      if (!matchQuery) return false;

      if (statusFilter === 'active') return acc.status === 'active';
      if (statusFilter === 'warned') return acc.status === 'warned';
      if (statusFilter === 'banned')
        return acc.status === 'temp_banned' || acc.status === 'perm_banned';
      if (statusFilter === 'soft_deleted') return acc.status === 'soft_deleted';
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'level_desc') return b.level - a.level;
      if (sortBy === 'level_asc') return a.level - b.level;
      if (sortBy === 'strikes_desc') return b.strikes - a.strikes;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [accounts, search, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedAccounts = filteredAccounts.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const selectableVisible = paginatedAccounts.filter((a) => a.role !== 'admin');
  const allVisibleSelected =
    selectableVisible.length > 0 &&
    selectableVisible.every((a) => selectedIds.includes(a.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(selectableVisible.map((a) => a.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const next = new Set(selectedIds);
      selectableVisible.forEach((a) => next.add(a.id));
      setSelectedIds(Array.from(next));
    }
  };

  const toggleSelectRow = (acc: AccountRecord) => {
    if (acc.role === 'admin') {
      showToast('Tài khoản Admin được bảo vệ, không thể chọn thao tác khóa/xóa hàng loạt.');
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(acc.id) ? prev.filter((id) => id !== acc.id) : [...prev, acc.id]
    );
  };

  const openBanModal = (targets: AccountRecord[], presetTier: BanTier = 'ban_7d') => {
    const allowed = targets.filter((t) => t.role !== 'admin');
    if (allowed.length === 0) {
      showToast('Không thể khóa hoặc cảnh cáo tài khoản quản trị viên (Admin).');
      return;
    }
    setBanTargets(allowed);
    setBanTier(presetTier);
    setBanCategory(BAN_REASON_PRESETS[0]);
    setBanNote('');
  };

  const handleConfirmBan = (e: React.FormEvent) => {
    e.preventDefault();
    if (banTargets.length === 0) return;
    const fullReason = `${banCategory}${banNote.trim() ? ` — ${banNote.trim()}` : ''}`;
    const targetIds = new Set(banTargets.map((t) => t.id));
    const stamp = nowStamp();

    setAccounts((prev) =>
      prev.map((acc) => {
        if (!targetIds.has(acc.id)) return acc;
        const nextStrikes = Math.min(3, acc.strikes + 1);
        let nextStatus: AccountRecord['status'] = acc.status;
        let nextUntil: string | undefined = acc.bannedUntil;
        let actionLabel = '';

        if (banTier === 'warn') {
          if (nextStrikes >= 3) {
            nextStatus = 'temp_banned';
            nextUntil = futureDate(7);
            actionLabel = 'Đủ 3/3 gậy → Tự động tạm khóa 7 ngày';
          } else {
            nextStatus = 'warned';
            actionLabel = `Cảnh cáo (+1 gậy · ${nextStrikes}/3)`;
          }
        } else if (banTier === 'ban_24h') {
          nextStatus = 'temp_banned';
          nextUntil = futureDate(1);
          actionLabel = 'Tạm khóa 24 giờ';
        } else if (banTier === 'ban_7d') {
          nextStatus = 'temp_banned';
          nextUntil = futureDate(7);
          actionLabel = 'Tạm khóa 7 ngày';
        } else if (banTier === 'ban_30d') {
          nextStatus = 'temp_banned';
          nextUntil = futureDate(30);
          actionLabel = 'Tạm khóa 30 ngày';
        } else {
          nextStatus = 'perm_banned';
          nextUntil = undefined;
          actionLabel = 'Khóa vĩnh viễn';
        }

        return {
          ...acc,
          status: nextStatus,
          strikes: nextStrikes,
          banReason: fullReason,
          bannedUntil: nextUntil,
          auditLogs: [
            {
              id: `log_${Date.now()}_${acc.id}`,
              action: actionLabel,
              reason: fullReason,
              actor: 'Nguyễn Văn Thơm',
              time: stamp,
            },
            ...acc.auditLogs,
          ],
        };
      })
    );

    fetch('/api/admin/accounts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ids: banTargets.map((t) => t.id),
        action: banTier,
        reason: fullReason,
      }),
    }).catch(() => {});

    showToast(`Đã áp dụng xử phạt cho ${banTargets.length} tài khoản và ghi Nhật ký kiểm toán.`);
    setBanTargets([]);
    setSelectedIds([]);
  };

  const handleRestoreOrUnban = (targets: AccountRecord[]) => {
    const targetIds = new Set(targets.map((t) => t.id));
    const stamp = nowStamp();
    setAccounts((prev) =>
      prev.map((acc) => {
        if (!targetIds.has(acc.id)) return acc;
        return {
          ...acc,
          status: 'active',
          bannedUntil: undefined,
          banReason: undefined,
          auditLogs: [
            {
              id: `log_${Date.now()}_${acc.id}`,
              action: acc.status === 'soft_deleted' ? 'Khôi phục tài khoản' : 'Gỡ khóa (Unban)',
              reason: 'Quản trị viên mở lại quyền hoạt động',
              actor: 'Nguyễn Văn Thơm',
              time: stamp,
            },
            ...acc.auditLogs,
          ],
        };
      })
    );
    fetch('/api/admin/accounts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ids: targets.map((t) => t.id),
        action: 'unban',
      }),
    }).catch(() => {});
    showToast(`Đã mở khóa / khôi phục ${targets.length} tài khoản.`);
    setSelectedIds([]);
  };

  const openDeleteModal = (acc: AccountRecord) => {
    if (acc.role === 'admin') {
      showToast('Tài khoản Admin được bảo vệ, không thể xóa.');
      return;
    }
    setDeleteTarget(acc);
    setDeleteMode('soft');
    setDeleteReason('');
    setConfirmEmailInput('');
  };

  const handleConfirmDelete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    if (!deleteReason.trim()) return;
    if (deleteMode === 'hard' && confirmEmailInput.trim() !== deleteTarget.email) return;

    const stamp = nowStamp();
    if (deleteMode === 'soft') {
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.id === deleteTarget.id
            ? {
                ...acc,
                status: 'soft_deleted',
                banReason: deleteReason.trim(),
                auditLogs: [
                  {
                    id: `log_${Date.now()}`,
                    action: 'Xóa mềm (Lưu trữ 30 ngày)',
                    reason: deleteReason.trim(),
                    actor: 'Nguyễn Văn Thơm',
                    time: stamp,
                  },
                  ...acc.auditLogs,
                ],
              }
            : acc
        )
      );
      fetch('/api/admin/accounts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: [deleteTarget.id],
          action: 'soft_delete',
          reason: deleteReason.trim(),
        }),
      }).catch(() => {});
      showToast(`Đã xóa mềm "${deleteTarget.displayName}" (có thể khôi phục trong 30 ngày).`);
    } else {
      setAccounts((prev) => prev.filter((acc) => acc.id !== deleteTarget.id));
      if (drawerAccountId === deleteTarget.id) setDrawerAccountId(null);
      fetch(`/api/admin/accounts?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      }).catch(() => {});
      showToast(`Đã xóa vĩnh viễn tài khoản "${deleteTarget.email}".`);
    }

    setDeleteTarget(null);
    setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
  };

  const handleExportCsv = () => {
    const source =
      selectedIds.length > 0
        ? accounts.filter((a) => selectedIds.includes(a.id))
        : filteredAccounts;
    const rows = [
      ['Ten nguoi dung', 'Username', 'Gmail', 'So dien thoai', 'Level', 'Ngay tao', 'Trang thai', 'So gay vi pham'],
      ...source.map((a) => [
        a.displayName,
        a.username,
        a.email,
        a.phone,
        `Lv.${a.level}`,
        formatDateVi(a.createdAt),
        a.status,
        String(a.strikes),
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inreallife-tai-khoan.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderStatusPill = (acc: AccountRecord) => {
    switch (acc.status) {
      case 'active':
        return <span className="status-badge-approved">Hoạt động</span>;
      case 'warned':
        return (
          <span className="status-badge-pending tabular-nums">
            Cảnh cáo ({acc.strikes}/3)
          </span>
        );
      case 'temp_banned':
        return (
          <span
            className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded tabular-nums"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              color: 'var(--status-danger)',
              border: '1px solid var(--status-danger-border)',
            }}
          >
            <Clock className="w-3 h-3" />
            Tạm khóa{acc.bannedUntil ? ` · ${acc.bannedUntil}` : ''}
          </span>
        );
      case 'perm_banned':
        return (
          <span
            className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded"
            style={{
              backgroundColor: '#dc2626',
              color: '#ffffff',
            }}
          >
            <Ban className="w-3 h-3" />
            Khóa vĩnh viễn
          </span>
        );
      case 'soft_deleted':
        return (
          <span className="item-id-badge" style={{ color: 'var(--text-muted)' }}>
            Đã xóa mềm
          </span>
        );
    }
  };

  const drawerAccount = useMemo(
    () => accounts.find((a) => a.id === drawerAccountId) || null,
    [accounts, drawerAccountId]
  );

  const selectedRecords = accounts.filter((a) => selectedIds.includes(a.id));

  return (
    <div className="page-container">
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

      {/* 1. Compact Header */}
      <div className="page-header">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="page-title">Quản lý tài khoản</h1>
          <span className="item-id-badge tabular-nums">
            {accounts.length} tài khoản
          </span>
        </div>

        <div className="page-header-actions">
          <button
            type="button"
            onClick={() => fetchAccounts()}
            className="btn-secondary cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
          <button type="button" onClick={handleExportCsv} className="btn-secondary cursor-pointer">
            <Download className="w-3.5 h-3.5" />
            <span>Xuất CSV</span>
          </button>
        </div>
      </div>

      {apiNotice && (
        <div
          className="p-3 rounded-lg border text-xs flex items-start gap-2.5"
          style={{
            backgroundColor: 'var(--status-warning-bg)',
            borderColor: 'var(--status-warning-border)',
            color: 'var(--status-warning)',
          }}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-semibold">Kết nối dữ liệu tài khoản Supabase: </span>
            <span>{apiNotice}</span>
          </div>
        </div>
      )}

      {/* 2. Compact Filter Toolbar + Bulk Action Bar */}
      <div className="surface-panel">
        <div className="p-3.5 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3">
          {/* Status tabs */}
          <div className="segment-group" role="tablist">
            {(
              [
                { id: 'all', label: `Tất cả (${accounts.length})` },
                { id: 'active', label: `Hoạt động (${accounts.filter((a) => a.status === 'active').length})` },
                { id: 'warned', label: `Cảnh cáo (${accounts.filter((a) => a.status === 'warned').length})` },
                {
                  id: 'banned',
                  label: `Đang khóa (${accounts.filter((a) => a.status === 'temp_banned' || a.status === 'perm_banned').length})`,
                },
                {
                  id: 'soft_deleted',
                  label: `Đã xóa mềm (${accounts.filter((a) => a.status === 'soft_deleted').length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`segment-btn tabular-nums ${statusFilter === tab.id ? 'active' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Sort */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative w-64">
              <Search className="filter-input-icon" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm tên, gmail, số điện thoại..."
                className="filter-input"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="filter-select"
              style={{ padding: '6px 10px' }}
              aria-label="Sắp xếp danh sách"
            >
              <option value="createdAt_desc">Ngày tạo: Mới nhất</option>
              <option value="level_desc">Level: Cao → Thấp</option>
              <option value="level_asc">Level: Thấp → Cao</option>
              <option value="strikes_desc">Vi phạm: Nhiều nhất</option>
            </select>
          </div>
        </div>

        {/* Bulk Action Bar (hiện khi tích chọn >= 1 tài khoản) */}
        {selectedIds.length > 0 && (
          <div
            className="px-4 py-2.5 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ backgroundColor: 'var(--brand-blue-soft)' }}
          >
            <span className="font-semibold text-blue-700 dark:text-blue-300 tabular-nums">
              Đã tích chọn {selectedIds.length} tài khoản
            </span>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => openBanModal(selectedRecords, 'warn')}
                className="triage-mini-btn"
              >
                <AlertTriangle className="w-3 h-3 text-amber-600" />
                <span>Cảnh cáo (+1 gậy)</span>
              </button>
              <button
                type="button"
                onClick={() => openBanModal(selectedRecords, 'ban_7d')}
                className="triage-mini-btn danger"
              >
                <Ban className="w-3 h-3" />
                <span>Khóa / Ban</span>
              </button>
              <button
                type="button"
                onClick={() => handleRestoreOrUnban(selectedRecords)}
                className="triage-mini-btn success"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Gỡ khóa / Khôi phục</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] ml-1"
              >
                Bỏ chọn
              </button>
            </div>
          </div>
        )}

        {/* 3. Data-Dense Table */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-xs text-[var(--text-muted)]">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600 mb-2" />
              <span>Đang tải danh sách tài khoản...</span>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-page)] text-[11.5px] font-semibold text-[var(--text-muted)]">
                  <th className="py-2.5 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      aria-label="Chọn tất cả tài khoản trên trang"
                      className="cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3">Tên người dùng</th>
                  <th className="py-2.5 px-3">Gmail</th>
                  <th className="py-2.5 px-3">Số điện thoại</th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSortBy((s) => (s === 'level_desc' ? 'level_asc' : 'level_desc'))
                      }
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                    >
                      <span>Level</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Ngày tạo</th>
                  <th className="py-2.5 px-3">Trạng thái</th>
                  <th className="py-2.5 pl-3 pr-4 text-right w-20">Thao tác</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--border-subtle)] text-[13px]">
                {paginatedAccounts.map((acc) => {
                  const isChecked = selectedIds.includes(acc.id);
                  const tier = getLevelTierColor(acc.level);
                  const isProtectedAdmin = acc.role === 'admin';

                  return (
                    <tr
                      key={acc.id}
                      onClick={() => setDrawerAccountId(acc.id)}
                      className={`cursor-pointer transition-colors ${
                        isChecked ? 'bg-[var(--brand-blue-soft)]' : 'hover:bg-[var(--bg-hover)]'
                      }`}
                      style={{ opacity: acc.status === 'soft_deleted' ? 0.6 : 1 }}
                    >
                      {/* Checkbox */}
                      <td
                        className="py-3 pl-4 pr-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={isProtectedAdmin}
                          onChange={() => toggleSelectRow(acc)}
                          title={
                            isProtectedAdmin
                              ? 'Tài khoản Admin được bảo vệ'
                              : `Chọn ${acc.displayName}`
                          }
                          className="cursor-pointer disabled:opacity-35"
                        />
                      </td>

                      {/* Tên người dùng + Avatar + Username */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 border"
                            style={
                              isProtectedAdmin
                                ? {
                                    backgroundColor: 'var(--brand-blue)',
                                    color: '#ffffff',
                                    borderColor: 'var(--brand-blue)',
                                  }
                                : {
                                    backgroundColor: 'var(--bg-page)',
                                    color: 'var(--text-secondary)',
                                    borderColor: 'var(--border-color)',
                                  }
                            }
                          >
                            {getInitials(acc.displayName)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                              <span className="truncate">{acc.displayName}</span>
                              {isProtectedAdmin && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.2 rounded bg-blue-600/10 text-blue-600">
                                  <ShieldCheck className="w-3 h-3" />
                                  Admin
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)]">
                              @{acc.username}
                              {acc.strikes > 0 && (
                                <span className="ml-2 text-amber-600 font-medium tabular-nums">
                                  · {acc.strikes}/3 gậy
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Gmail */}
                      <td className="py-3 px-3 font-mono text-[12px] text-[var(--text-secondary)]">
                        {acc.email}
                      </td>

                      {/* Số điện thoại */}
                      <td className="py-3 px-3 tabular-nums text-[12.5px] text-[var(--text-secondary)] whitespace-nowrap">
                        {acc.phone}
                      </td>

                      {/* Level */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span
                            className="px-2 py-0.5 rounded text-[11px] font-bold tabular-nums border"
                            style={{
                              color: tier.color,
                              backgroundColor: tier.bg,
                              borderColor: tier.border,
                            }}
                          >
                            Lv.{acc.level}
                          </span>
                          <span className="text-[11px] text-[var(--text-light)] tabular-nums">
                            {tier.label}
                          </span>
                        </div>
                      </td>

                      {/* Ngày tạo */}
                      <td className="py-3 px-3 tabular-nums text-[12px] text-[var(--text-muted)] whitespace-nowrap">
                        {formatDateVi(acc.createdAt)}
                      </td>

                      {/* Trạng thái */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {renderStatusPill(acc)}
                      </td>

                      {/* Action Menu (...) */}
                      <td
                        className="py-3 pl-3 pr-4 text-right relative"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((cur) => (cur === acc.id ? null : acc.id))
                          }
                          className="btn-icon-subtle"
                          aria-label="Mở menu thao tác"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {openMenuId === acc.id && (
                          <div
                            className="header-dropdown text-left"
                            style={{ width: '204px', right: '16px', top: '42px' }}
                          >
                            <div className="dropdown-menu-list">
                              <button
                                type="button"
                                onClick={() => {
                                  setDrawerAccountId(acc.id);
                                  setOpenMenuId(null);
                                }}
                                className="dropdown-menu-item"
                              >
                                <History className="w-3.5 h-3.5" />
                                <span>Hồ sơ &amp; Nhật ký</span>
                              </button>

                              {!isProtectedAdmin && (
                                <>
                                  <div className="dropdown-divider" />

                                  {acc.status === 'active' || acc.status === 'warned' ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          openBanModal([acc], 'warn');
                                          setOpenMenuId(null);
                                        }}
                                        className="dropdown-menu-item"
                                      >
                                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                        <span>Cảnh cáo (+1 gậy)</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          openBanModal([acc], 'ban_7d');
                                          setOpenMenuId(null);
                                        }}
                                        className="dropdown-menu-item logout-item"
                                      >
                                        <Ban className="w-3.5 h-3.5 text-red-600" />
                                        <span>Khóa / Ban tài khoản</span>
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleRestoreOrUnban([acc]);
                                        setOpenMenuId(null);
                                      }}
                                      className="dropdown-menu-item"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>
                                        {acc.status === 'soft_deleted'
                                          ? 'Khôi phục tài khoản'
                                          : 'Gỡ khóa (Unban)'}
                                      </span>
                                    </button>
                                  )}

                                  <div className="dropdown-divider" />

                                  <button
                                    type="button"
                                    onClick={() => {
                                      openDeleteModal(acc);
                                      setOpenMenuId(null);
                                    }}
                                    className="dropdown-menu-item logout-item"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 text-red-600" />
                                    <span>Xóa tài khoản...</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {paginatedAccounts.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center text-xs text-[var(--text-muted)]"
                    >
                      Không tìm thấy tài khoản nào phù hợp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* 4. Table Pagination Footer */}
        <div className="px-4 py-3 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <span className="tabular-nums">
            Hiển thị{' '}
            <strong className="text-[var(--text-primary)]">
              {filteredAccounts.length === 0 ? 0 : (safePage - 1) * pageSize + 1}
            </strong>{' '}
            –{' '}
            <strong className="text-[var(--text-primary)]">
              {Math.min(safePage * pageSize, filteredAccounts.length)}
            </strong>{' '}
            trên <strong className="text-[var(--text-primary)]">{filteredAccounts.length}</strong> tài khoản
          </span>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span>Hiển thị:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="filter-select"
                style={{ padding: '4px 8px', fontSize: '12px' }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-icon-subtle disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => setPage(pNum)}
                  className="w-7 h-7 rounded-md text-xs font-semibold tabular-nums border transition-colors"
                  style={
                    pNum === safePage
                      ? {
                          backgroundColor: 'var(--brand-blue)',
                          color: '#ffffff',
                          borderColor: 'var(--brand-blue)',
                        }
                      : {
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--text-secondary)',
                          borderColor: 'var(--border-color)',
                        }
                  }
                >
                  {pNum}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="btn-icon-subtle disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
          MODAL 1: XỬ PHẠT / BAN PHÂN CẤP (BẮT BUỘC LÝ DO + QUY TẮC 3 GẬY)
          ================================================================= */}
      {banTargets.length > 0 && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2 className="modal-title">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                <span>
                  Xử phạt &amp; Khóa tài khoản ({banTargets.length})
                </span>
              </h2>
              <button
                type="button"
                onClick={() => setBanTargets([])}
                className="btn-icon-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmBan}>
              <div className="modal-body">
                <div className="p-2.5 rounded-lg bg-[var(--bg-page)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
                  Đối tượng:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {banTargets.map((t) => `${t.displayName} (${t.email})`).join(', ')}
                  </strong>
                </div>

                {/* Chọn mức độ phạt */}
                <div className="form-group">
                  <label className="form-label">Mức độ xử lý (Phân cấp)</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'warn', label: 'Cảnh cáo (+1 gậy)', sub: 'Đủ 3/3 gậy tự động khóa 7 ngày' },
                        { id: 'ban_24h', label: 'Tạm khóa 24 giờ', sub: 'Tự mở lại sau 1 ngày' },
                        { id: 'ban_7d', label: 'Tạm khóa 7 ngày', sub: 'Vi phạm GPS / bùng hẹn lặp lại' },
                        { id: 'ban_30d', label: 'Tạm khóa 30 ngày', sub: 'Vi phạm nghiêm trọng' },
                        { id: 'perm_ban', label: 'Khóa vĩnh viễn', sub: 'Đóng băng vĩnh viễn phiên đăng nhập' },
                      ] as const
                    ).map((opt) => (
                      <label
                        key={opt.id}
                        className="p-2.5 rounded-lg border cursor-pointer flex items-start gap-2 transition-colors"
                        style={{
                          borderColor:
                            banTier === opt.id ? 'var(--brand-blue)' : 'var(--border-color)',
                          backgroundColor:
                            banTier === opt.id ? 'var(--brand-blue-soft)' : 'var(--bg-page)',
                        }}
                      >
                        <input
                          type="radio"
                          name="banTier"
                          checked={banTier === opt.id}
                          onChange={() => setBanTier(opt.id)}
                          className="mt-0.5"
                        />
                        <div>
                          <div className="text-xs font-semibold text-[var(--text-primary)]">
                            {opt.label}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">{opt.sub}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Bắt buộc chọn nhóm lý do */}
                <div className="form-group">
                  <label className="form-label">Nhóm vi phạm (Bắt buộc ghi Audit Log)</label>
                  <select
                    value={banCategory}
                    onChange={(e) => setBanCategory(e.target.value)}
                    className="form-select"
                  >
                    {BAN_REASON_PRESETS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Ghi chú bằng chứng / lý do chi tiết</label>
                  <textarea
                    rows={2}
                    required
                    value={banNote}
                    onChange={(e) => setBanNote(e.target.value)}
                    className="form-textarea"
                    placeholder="VD: Phát hiện nhảy tọa độ GPS 215m lúc 08:47 tại Thảo Cầm Viên..."
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setBanTargets([])}
                  className="btn-secondary"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={!banNote.trim()}
                  className="btn-danger-outline disabled:opacity-45"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Xác nhận xử phạt</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================
          MODAL 2: XÓA AN TOÀN 2 LỚP (SOFT DELETE 30 NGÀY / HARD DELETE GÕ EMAIL)
          ================================================================= */}
      {deleteTarget && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2 className="modal-title">
                <UserX className="w-4 h-4 text-red-600" />
                <span>Xóa tài khoản an toàn</span>
              </h2>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="btn-icon-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDelete}>
              <div className="modal-body">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label
                    className="p-3 rounded-lg border cursor-pointer space-y-1"
                    style={{
                      borderColor:
                        deleteMode === 'soft' ? 'var(--brand-blue)' : 'var(--border-color)',
                      backgroundColor:
                        deleteMode === 'soft' ? 'var(--brand-blue-soft)' : 'var(--bg-page)',
                    }}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                      <input
                        type="radio"
                        name="deleteMode"
                        checked={deleteMode === 'soft'}
                        onChange={() => setDeleteMode('soft')}
                      />
                      <span>Xóa mềm (Khuyên dùng)</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Ẩn tài khoản &amp; lưu trữ 30 ngày, có thể khôi phục, không làm lỗi dữ liệu đội/rương liên quan.
                    </p>
                  </label>

                  <label
                    className="p-3 rounded-lg border cursor-pointer space-y-1"
                    style={{
                      borderColor:
                        deleteMode === 'hard'
                          ? 'var(--status-danger)'
                          : 'var(--border-color)',
                      backgroundColor:
                        deleteMode === 'hard' ? 'var(--status-danger-bg)' : 'var(--bg-page)',
                    }}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-red-600">
                      <input
                        type="radio"
                        name="deleteMode"
                        checked={deleteMode === 'hard'}
                        onChange={() => setDeleteMode('hard')}
                      />
                      <span>Xóa vĩnh viễn</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Xóa hoàn toàn khỏi hệ thống, không thể hoàn tác. Yêu cầu gõ lại email xác nhận.
                    </p>
                  </label>
                </div>

                <div className="form-group">
                  <label className="form-label">Lý do xóa (Bắt buộc lưu Audit Log)</label>
                  <input
                    type="text"
                    required
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    className="form-input"
                    placeholder="VD: Tài khoản clone spam hoặc theo yêu cầu xóa dữ liệu của người dùng..."
                  />
                </div>

                {deleteMode === 'hard' && (
                  <div className="form-group">
                    <label className="form-label">
                      Gõ lại chính xác email{' '}
                      <code className="px-1.5 py-0.5 rounded bg-[var(--bg-page)] border border-[var(--border-color)] text-red-600">
                        {deleteTarget.email}
                      </code>{' '}
                      để xác nhận:
                    </label>
                    <input
                      type="text"
                      required
                      value={confirmEmailInput}
                      onChange={(e) => setConfirmEmailInput(e.target.value)}
                      className="form-input font-mono"
                      placeholder={deleteTarget.email}
                    />
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="btn-secondary"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={
                    !deleteReason.trim() ||
                    (deleteMode === 'hard' && confirmEmailInput.trim() !== deleteTarget.email)
                  }
                  className="btn-danger-outline disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {deleteMode === 'soft' ? 'Xác nhận Xóa mềm' : 'Xóa vĩnh viễn'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================
          SLIDE-OVER DRAWER: HỒ SƠ CHI TIẾT + LEVEL + NHẬT KÝ KIỂM TOÁN (AUDIT LOG)
          ================================================================= */}
      {drawerAccount && (
        <>
          <div
            className="drawer-backdrop"
            onClick={() => setDrawerAccountId(null)}
            aria-hidden="true"
          />
          <aside className="drawer-panel" role="dialog" aria-label="Chi tiết tài khoản">
            <div className="drawer-header">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[15px] text-[var(--text-primary)] truncate">
                    {drawerAccount.displayName}
                  </span>
                  {renderStatusPill(drawerAccount)}
                </div>
                <div className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                  {drawerAccount.email} · @{drawerAccount.username}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerAccountId(null)}
                className="btn-icon-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="drawer-body">
              {/* Info Grid */}
              <div className="p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-page)] grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Số điện thoại</div>
                  <div className="font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                    {drawerAccount.phone}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Ngày tạo</div>
                  <div className="font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                    {formatDateVi(drawerAccount.createdAt)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Cấp độ (Level / EXP)</div>
                  <div className="font-semibold text-blue-600 tabular-nums mt-0.5">
                    Lv.{drawerAccount.level} · {drawerAccount.exp.toLocaleString('vi-VN')} EXP
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Điểm vi phạm (3-Strike)</div>
                  <div
                    className="font-semibold tabular-nums mt-0.5"
                    style={{
                      color:
                        drawerAccount.strikes >= 2
                          ? 'var(--status-danger)'
                          : 'var(--status-success)',
                    }}
                  >
                    {drawerAccount.strikes} / 3 gậy
                  </div>
                </div>
              </div>

              {drawerAccount.banReason && (
                <div
                  className="p-3 rounded-lg border text-xs space-y-1"
                  style={{
                    backgroundColor: 'var(--status-danger-bg)',
                    borderColor: 'var(--status-danger-border)',
                    color: 'var(--status-danger)',
                  }}
                >
                  <div className="font-semibold">Lý do hạn chế hiện tại:</div>
                  <div>{drawerAccount.banReason}</div>
                  {drawerAccount.bannedUntil && (
                    <div className="text-[11px] tabular-nums">
                      Hết hạn khóa: <strong>{drawerAccount.bannedUntil}</strong>
                    </div>
                  )}
                </div>
              )}

              {/* Audit Log Timeline */}
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                  Nhật ký kiểm toán (Audit Log)
                </h4>
                {drawerAccount.auditLogs.length === 0 ? (
                  <div className="p-4 rounded-lg border border-[var(--border-color)] text-center text-xs text-[var(--text-muted)] flex flex-col items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Tài khoản sạch, chưa có lịch sử cảnh cáo hay xử phạt.</span>
                  </div>
                ) : (
                  <div className="border border-[var(--border-color)] rounded-lg divide-y divide-[var(--border-subtle)] overflow-hidden">
                    {drawerAccount.auditLogs.map((log) => (
                      <div key={log.id} className="p-3 bg-[var(--bg-card)] space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {log.action}
                          </span>
                          <span className="text-[10.5px] text-[var(--text-light)] tabular-nums">
                            {log.time}
                          </span>
                        </div>
                        <p className="text-[var(--text-secondary)] leading-relaxed">{log.reason}</p>
                        <div className="text-[10.5px] text-[var(--text-muted)]">
                          Thực hiện bởi: <strong>{log.actor}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {drawerAccount.role !== 'admin' && (
              <div className="drawer-footer">
                {drawerAccount.status === 'active' || drawerAccount.status === 'warned' ? (
                  <button
                    type="button"
                    onClick={() => openBanModal([drawerAccount], 'ban_7d')}
                    className="btn-danger-outline"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Khóa / Ban</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRestoreOrUnban([drawerAccount])}
                    className="btn-primary"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>
                      {drawerAccount.status === 'soft_deleted' ? 'Khôi phục' : 'Gỡ khóa'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openDeleteModal(drawerAccount)}
                  className="btn-secondary"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  <span>Xóa</span>
                </button>
              </div>
            )}
          </aside>
        </>
      )}
    </div>
  );
}
