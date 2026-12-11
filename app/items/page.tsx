'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Gift,
  Sparkles,
  Plus,
  Search,
  MapPin,
  Edit3,
  Trash2,
  X,
  FolderOpen,
  Upload,
  Image as ImageIcon,
  RefreshCw,
  Loader2,
  AlertCircle,
  Globe,
  ChevronRight,
  ArrowLeft,
  Layers,
  Gem,
  Crown,
  Star,
  Lock,
  Copy,
} from 'lucide-react';
import { AIPromptStudioDrawer } from '../../components/ai/AIPromptStudioDrawer';
import {
  FolderImportModal,
  ImportedFolderItem,
} from '../../components/ai/FolderImportModal';
import { AIDraftItem } from '../../lib/ai/guardrails';

interface ItemData {
  id: string;
  name: string;
  regionId: string;
  regionName: string;
  district: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  category: string;
  historicalLore: string;
  suggestedLat: number | null;
  suggestedLng: number | null;
  gamePerk: string;
  model3dFile: string;
  imageUrl: string;
  isActive: boolean;
}

interface RegionOption {
  id: string;
  name: string;
  province_code?: string;
}

type ActiveView =
  | { type: 'hub' }
  | { type: 'universal' }
  | { type: 'region'; regionId: string }
  | { type: 'rarity'; rarity: 'common' | 'rare' | 'epic' | 'legendary' };

const DEFAULT_REGIONS: RegionOption[] = [
  { id: 'GLOBAL', name: 'Toàn Bản Đồ' },
  { id: 'HCM', name: 'Hồ Chí Minh' },
  { id: 'BINH_DUONG', name: 'Bình Dương' },
  { id: 'DONG_NAI', name: 'Đồng Nai' },
];

const RARITY_LABELS: Record<'common' | 'rare' | 'epic' | 'legendary', string> = {
  common: 'Thường',
  rare: 'Hiếm',
  epic: 'Sử thi',
  legendary: 'Huyền thoại',
};

const RARITY_ID_CODE: Record<'common' | 'rare' | 'epic' | 'legendary', string> = {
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

function generateAutoItemId(
  regionId: string,
  rarity: 'common' | 'rare' | 'epic' | 'legendary',
  existingIds: string[]
): string {
  const rarityCode = RARITY_ID_CODE[rarity] || 'TH';
  const isUniversal = (regionId || 'GLOBAL').trim().toUpperCase() === 'GLOBAL';
  const prefix = isUniversal
    ? `UNI_${rarityCode}_`
    : `VP_${getRegionShortCode(regionId)}_${rarityCode}_`;

  let maxNum = 0;
  const rx = new RegExp(`^${prefix}(\\d+)$`, 'i');
  for (const id of existingIds) {
    const match = id.trim().match(rx);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(2, '0')}`;
}

const RARITY_THEME: Record<
  'common' | 'rare' | 'epic' | 'legendary',
  {
    bg: string;
    border: string;
    accent: string;
    dot: string;
    subtext: string;
  }
> = {
  common: {
    bg: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
    border: '#94a3b8',
    accent: '#475569',
    dot: '#94a3b8',
    subtext: '#475569',
  },
  rare: {
    bg: 'linear-gradient(135deg, #faf5ff 0%, #e9d5ff 100%)',
    border: '#9333ea',
    accent: '#7e22ce',
    dot: '#9333ea',
    subtext: '#6b21a8',
  },
  epic: {
    bg: 'linear-gradient(135deg, #fdf2f8 0%, #fbcfe8 100%)',
    border: '#ec4899',
    accent: '#db2777',
    dot: '#ec4899',
    subtext: '#9d174d',
  },
  legendary: {
    bg: 'linear-gradient(135deg, #fef2f2 0%, #fecaca 100%)',
    border: '#ef4444',
    accent: '#dc2626',
    dot: '#ef4444',
    subtext: '#991b1b',
  },
};

function shortRegionLabel(id: string, name?: string): string {
  if (id === 'HCM') return 'Hồ Chí Minh';
  if (id === 'BINH_DUONG') return 'Bình Dương';
  if (id === 'DONG_NAI') return 'Đồng Nai';
  if (id === 'GLOBAL') return 'Chung';
  return (name || id).replace(/^TP\.\s*|^Tỉnh\s*/i, '');
}

function withCacheBust(url: string, version: number): string {
  const trimmed = (url || '').trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  const sep = trimmed.includes('?') ? '&' : '?';
  return `${trimmed}${sep}v=${version}`;
}

export default function ItemsManagementPage() {
  const [items, setItems] = useState<ItemData[]>([]);
  const [regions, setRegions] = useState<RegionOption[]>(DEFAULT_REGIONS);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<ActiveView>({ type: 'hub' });
  const [search, setSearch] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAIDrawerOpen, setIsAIDrawerOpen] = useState(false);
  const [isFolderImportOpen, setIsFolderImportOpen] = useState(false);
  const [isUploadingSingleAsset, setIsUploadingSingleAsset] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [imgVersion, setImgVersion] = useState<number>(() => Date.now());
  const [editingItem, setEditingItem] = useState<ItemData | null>(null);

  const [formData, setFormData] = useState<Partial<ItemData>>({
    id: '',
    name: '',
    regionId: 'GLOBAL',
    regionName: 'Toàn Bản Đồ',
    district: 'Mọi địa điểm',
    rarity: 'common',
    category: 'universal',
    historicalLore: '',
    suggestedLat: null,
    suggestedLng: null,
    gamePerk: '',
    model3dFile: '',
    imageUrl: '',
    isActive: true,
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchItemsFromSupabase = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setFetchError(null);
    try {
      const res = await fetch('/api/admin/items', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể tải danh sách vật phẩm từ Supabase.');
      }
      setItems(Array.isArray(data.items) ? data.items : []);
      if (Array.isArray(data.regions) && data.regions.length > 0) {
        setRegions(data.regions);
      }
      setBrokenImages({});
      setImgVersion(Date.now());
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItemsFromSupabase();
  }, [fetchItemsFromSupabase]);

  const regionalOptions = regions.filter((r) => r.id !== 'GLOBAL');

  const getRegionName = (regionId: string) =>
    regions.find((r) => r.id === regionId)?.name || regionId;

  const isSearchingFromHub = activeView.type === 'hub' && search.trim().length > 0;
  const showItemsGrid = activeView.type !== 'hub' || isSearchingFromHub;

  const displayedItems = items.filter((item) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q);
    if (!matchSearch) return false;

    if (activeView.type === 'universal') {
      return item.regionId === 'GLOBAL' || item.category === 'universal';
    }
    if (activeView.type === 'region') {
      return item.regionId === activeView.regionId;
    }
    if (activeView.type === 'rarity') {
      return item.rarity === activeView.rarity;
    }
    return true;
  });

  const handleOpenModal = (item?: ItemData) => {
    if (item) {
      setEditingItem(item);
      setFormData({ ...item });
    } else {
      setEditingItem(null);
      const defaultRegionId =
        activeView.type === 'region'
          ? activeView.regionId
          : activeView.type === 'universal'
          ? 'GLOBAL'
          : 'HCM';
      const defaultRarity = activeView.type === 'rarity' ? activeView.rarity : 'common';
      const autoId = generateAutoItemId(
        defaultRegionId,
        defaultRarity,
        items.map((it) => it.id)
      );

      setFormData({
        id: autoId,
        name: '',
        regionId: defaultRegionId,
        regionName: getRegionName(defaultRegionId),
        district: defaultRegionId === 'GLOBAL' ? 'Mọi địa điểm' : 'Trung tâm',
        rarity: defaultRarity,
        category: defaultRegionId === 'GLOBAL' ? 'universal' : 'heritage',
        historicalLore: '',
        suggestedLat: null,
        suggestedLng: null,
        gamePerk: '',
        model3dFile: '',
        imageUrl: '',
        isActive: true,
      });
    }
    setIsModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) return;

    const resolvedRegionId = formData.regionId || 'GLOBAL';
    const resolvedRarity = (formData.rarity as ItemData['rarity']) || 'common';
    const resolvedId = editingItem
      ? editingItem.id
      : generateAutoItemId(
          resolvedRegionId,
          resolvedRarity,
          items.map((it) => it.id)
        );

    const cleanItem: ItemData = {
      id: resolvedId,
      name: formData.name.trim(),
      regionId: resolvedRegionId,
      regionName: getRegionName(resolvedRegionId),
      district: (formData.district || 'Mọi địa điểm').trim(),
      rarity: resolvedRarity,
      category: resolvedRegionId === 'GLOBAL' ? 'universal' : formData.category || 'heritage',
      historicalLore: (formData.historicalLore || '').trim(),
      suggestedLat:
        formData.suggestedLat != null && Number.isFinite(Number(formData.suggestedLat))
          ? Number(formData.suggestedLat)
          : null,
      suggestedLng:
        formData.suggestedLng != null && Number.isFinite(Number(formData.suggestedLng))
          ? Number(formData.suggestedLng)
          : null,
      gamePerk: (formData.gamePerk || '').trim(),
      model3dFile: (formData.model3dFile || '').trim(),
      imageUrl: (formData.imageUrl || '').trim(),
      isActive: formData.isActive !== false,
    };

    if (editingItem) {
      setItems((prev) => prev.map((i) => (i.id === editingItem.id ? cleanItem : i)));
      setImgVersion(Date.now());
      setBrokenImages({});
      setIsModalOpen(false);
      const res = await fetch('/api/admin/items', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanItem),
      });
      showToast(
        res.ok
          ? `Đã lưu thay đổi "${cleanItem.name}" lên Supabase`
          : `Đã cập nhật "${cleanItem.name}" trên giao diện`
      );
    } else {
      setItems((prev) => [cleanItem, ...prev]);
      setIsModalOpen(false);
      const res = await fetch('/api/admin/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanItem),
      });
      if (res.ok) {
        await fetchItemsFromSupabase(true);
      }
      showToast(
        res.ok
          ? `Đã thêm "${cleanItem.name}" (${cleanItem.id}) vào Supabase`
          : `Đã thêm "${cleanItem.name}" trên giao diện`
      );
    }
  };

  const handleDeleteItem = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc muốn xóa vật phẩm "${name}"?`)) return;
    setItems((prev) => prev.filter((i) => i.id !== id));
    const res = await fetch(`/api/admin/items?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    showToast(
      res.ok ? `Đã xóa "${name}" khỏi Supabase` : `Đã gỡ "${name}" trên giao diện`
    );
  };

  const handleApproveAIItem = async (draft: AIDraftItem) => {
    const mappedRegionId = draft.regionId === 'UNIVERSAL' ? 'GLOBAL' : draft.regionId;
    const newItem: ItemData = {
      id: draft.id,
      name: draft.name,
      regionId: mappedRegionId,
      regionName: getRegionName(mappedRegionId),
      district: draft.district,
      rarity: draft.rarity,
      category: draft.scope === 'universal' ? 'universal' : draft.category,
      historicalLore: draft.historicalLore,
      suggestedLat: draft.scope === 'universal' ? null : draft.suggestedLat,
      suggestedLng: draft.scope === 'universal' ? null : draft.suggestedLng,
      gamePerk: draft.gamePerk,
      model3dFile: draft.model3dFile,
      imageUrl: draft.imageUrl || '',
      isActive: true,
    };

    setItems((prev) => [newItem, ...prev.filter((i) => i.id !== newItem.id)]);
    const res = await fetch('/api/admin/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newItem),
    });
    showToast(
      res.ok
        ? `Đã duyệt & lưu "${newItem.name}" vào Supabase`
        : `Đã duyệt "${newItem.name}" trên giao diện`
    );
  };

  const handleImportFromFolder = async (imported: ImportedFolderItem[]) => {
    const converted: ItemData[] = imported.map((it) => {
      const mappedRegion = it.regionId === 'UNIVERSAL' ? 'GLOBAL' : it.regionId;
      return {
        id: it.id,
        name: it.name,
        regionId: mappedRegion,
        regionName: getRegionName(mappedRegion),
        district: it.district,
        rarity: it.rarity,
        category: mappedRegion === 'GLOBAL' ? 'universal' : it.category,
        historicalLore: it.historicalLore,
        suggestedLat: mappedRegion === 'GLOBAL' ? null : it.suggestedLat,
        suggestedLng: mappedRegion === 'GLOBAL' ? null : it.suggestedLng,
        gamePerk: it.gamePerk,
        model3dFile: it.model3dFile,
        imageUrl: it.imageUrl || '',
        isActive: true,
      };
    });

    setItems((prev) => [...converted, ...prev]);
    await fetch('/api/admin/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: converted }),
    });
    showToast(`Đã tải và nhập ${converted.length} vật phẩm từ thư mục`);
  };

  const handleUploadSingleAsset = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingSingleAsset(true);
    try {
      const fd = new FormData();
      fd.append('files', file);
      const res = await fetch('/api/admin/upload-item', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.uploaded?.[0]) {
        throw new Error(data.error || 'Tải tệp thất bại.');
      }
      const u = data.uploaded[0] as { url: string; savedName: string; kind: 'image' | 'model3d' };
      if (u.kind === 'image') {
        setFormData((prev) => ({ ...prev, imageUrl: u.url }));
        setImgVersion(Date.now());
        showToast(`Đã tải ảnh "${file.name}"`);
      } else {
        setFormData((prev) => ({ ...prev, model3dFile: u.savedName }));
        showToast(`Đã tải file 3D "${file.name}"`);
      }
    } catch (err) {
      showToast(`Lỗi tải tệp: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsUploadingSingleAsset(false);
      e.target.value = '';
    }
  };

  // Counts for category buttons
  const universalCount = items.filter(
    (i) => i.regionId === 'GLOBAL' || i.category === 'universal'
  ).length;
  const regionalCount = items.filter(
    (i) => i.regionId !== 'GLOBAL' && i.category !== 'universal'
  ).length;
  const commonCount = items.filter((i) => i.rarity === 'common').length;
  const rareCount = items.filter((i) => i.rarity === 'rare').length;
  const epicCount = items.filter((i) => i.rarity === 'epic').length;
  const legendaryCount = items.filter((i) => i.rarity === 'legendary').length;
  const withImageCount = items.filter((i) => i.imageUrl && i.imageUrl.trim() !== '').length;

  return (
    <div className="page-container">
      {/* Minimalist Toast */}
      {toastMessage && (
        <div
          className="fixed bottom-5 right-5 z-50 px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-center gap-2"
          style={{
            backgroundColor: 'var(--text-primary)',
            color: 'var(--bg-card)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Compact Header */}
      <div className="page-header">
        <h1 className="page-title">Quản lý vật phẩm</h1>

        <div className="page-header-actions">
          <button
            type="button"
            onClick={() => fetchItemsFromSupabase()}
            className="btn-secondary cursor-pointer"
            title="Tải lại từ Supabase"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFolderImportOpen(true)}
            className="btn-secondary cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Tải từ thư mục</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAIDrawerOpen(true)}
            className="btn-secondary cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Tạo bằng AI</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="btn-primary cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm vật phẩm</span>
          </button>
        </div>
      </div>

      {/* 2. Thanh thống kê phía trên (giao diện cũ gọn nhẹ: Tổng vật phẩm | Thường | Hiếm | Sử thi | Huyền thoại) */}
      <div
        className="stat-cards-grid"
        style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}
      >
        <div
          className="stat-card cursor-pointer"
          onClick={() => setActiveView({ type: 'hub' })}
        >
          <div className="stat-card-label">Tổng vật phẩm</div>
          <div className="stat-card-row">
            <div className="stat-card-value">{items.length}</div>
          </div>
        </div>

        {(
          [
            { key: 'common' as const, label: 'Thường', count: commonCount },
            { key: 'rare' as const, label: 'Hiếm', count: rareCount },
            { key: 'epic' as const, label: 'Sử thi', count: epicCount },
            { key: 'legendary' as const, label: 'Huyền thoại', count: legendaryCount },
          ]
        ).map(({ key, label, count }) => {
          const theme = RARITY_THEME[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveView({ type: 'rarity', rarity: key })}
              className="stat-card text-left cursor-pointer"
            >
              <div className="stat-card-label">{label}</div>
              <div className="stat-card-row">
                <div className="stat-card-value" style={{ color: theme.accent }}>
                  {count}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Error Banner */}
      {fetchError && (
        <div
          className="p-3 rounded-lg border text-xs flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--status-danger-bg)',
            borderColor: 'var(--status-danger-border)',
            color: 'var(--status-danger)',
          }}
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{fetchError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchItemsFromSupabase()}
            className="btn-secondary"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* 3. Main Workspace: Category Hub <-> Items Grid */}
      <div className="surface-panel p-5 space-y-5">
        {/* Top Bar inside panel: Breadcrumb + Search + Region switcher (when inside Khu vực) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[var(--border-subtle)]">
          {/* Breadcrumb path: vật phẩm / khu vực / Hồ Chí Minh  or  vật phẩm / chung */}
          <nav
            aria-label="Đường dẫn danh mục vật phẩm"
            className="flex items-center flex-wrap gap-1.5 text-[13px]"
          >
            {showItemsGrid && (
              <button
                type="button"
                onClick={() => {
                  setActiveView({ type: 'hub' });
                  setSearch('');
                }}
                className="btn-icon-subtle mr-1"
                title="Quay lại danh mục"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setActiveView({ type: 'hub' });
                setSearch('');
              }}
              className={`font-semibold transition-colors ${
                showItemsGrid
                  ? 'text-[var(--text-muted)] hover:text-blue-600'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              Vật phẩm
            </button>

            {activeView.type === 'universal' && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--text-light)]" />
                <span className="font-semibold text-[var(--text-primary)]">Chung</span>
              </>
            )}

            {activeView.type === 'region' && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--text-light)]" />
                <span className="text-[var(--text-muted)] font-medium">Khu vực</span>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--text-light)]" />
                <span className="font-semibold text-[var(--text-primary)]">
                  {shortRegionLabel(activeView.regionId, getRegionName(activeView.regionId))}
                </span>
              </>
            )}

            {activeView.type === 'rarity' && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--text-light)]" />
                <span className="font-semibold text-[var(--text-primary)]">
                  {RARITY_LABELS[activeView.rarity]}
                </span>
              </>
            )}

            {isSearchingFromHub && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--text-light)]" />
                <span className="font-semibold text-[var(--text-primary)]">
                  Tìm kiếm &ldquo;{search}&rdquo;
                </span>
              </>
            )}
          </nav>

          {/* Right tools: Region selector (only when in Khu vực) + Search */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {activeView.type === 'region' && (
              <div className="segment-group">
                {regionalOptions.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveView({ type: 'region', regionId: r.id })}
                    className={`segment-btn ${activeView.regionId === r.id ? 'active' : ''}`}
                  >
                    {shortRegionLabel(r.id, r.name)}
                  </button>
                ))}
              </div>
            )}

            <div className="relative w-56">
              <Search className="filter-input-icon" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên, mã vật phẩm..."
                className="filter-input"
              />
            </div>
          </div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center text-xs text-[var(--text-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600 mb-2" />
            <span>Đang tải vật phẩm từ Supabase...</span>
          </div>
        ) : !showItemsGrid ? (
          /* A. MÀN HÌNH DANH MỤC KHỞI ĐẦU: Chung | Khu vực | Thường | Hiếm | Sử thi | Huyền thoại */
          <div className="space-y-6 py-2">
            {/* Nhóm 1: Phân theo phạm vi (Chung / Khu vực) */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Theo phạm vi
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveView({ type: 'universal' })}
                  className="p-4 rounded-lg border border-[var(--border-color)] bg-[var(--bg-page)] hover:border-blue-600 hover:bg-[var(--brand-blue-soft)] transition-all text-left flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center text-blue-600">
                      <Globe className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[15px] font-semibold text-[var(--text-primary)]">
                        Chung
                      </div>
                      <div className="text-xs text-[var(--text-muted)] tabular-nums">
                        {universalCount} vật phẩm
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-light)] group-hover:text-blue-600 transition-colors" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView({ type: 'region', regionId: 'HCM' })}
                  className="p-4 rounded-lg border border-[var(--border-color)] bg-[var(--bg-page)] hover:border-blue-600 hover:bg-[var(--brand-blue-soft)] transition-all text-left flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center text-blue-600">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[15px] font-semibold text-[var(--text-primary)]">
                        Khu vực
                      </div>
                      <div className="text-xs text-[var(--text-muted)] tabular-nums">
                        {regionalCount} vật phẩm · Mặc định Hồ Chí Minh
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-light)] group-hover:text-blue-600 transition-colors" />
                </button>
              </div>
            </div>

            {/* Nhóm 2: Phân theo độ hiếm (Thường: Bạc / Hiếm: Tím / Sử thi: Hồng / Huyền thoại: Đỏ) */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Theo độ hiếm
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    key: 'common' as const,
                    label: 'Thường',
                    count: commonCount,
                    Icon: Layers,
                  },
                  {
                    key: 'rare' as const,
                    label: 'Hiếm',
                    count: rareCount,
                    Icon: Star,
                  },
                  {
                    key: 'epic' as const,
                    label: 'Sử thi',
                    count: epicCount,
                    Icon: Gem,
                  },
                  {
                    key: 'legendary' as const,
                    label: 'Huyền thoại',
                    count: legendaryCount,
                    Icon: Crown,
                  },
                ].map(({ key, label, count, Icon }) => {
                  const theme = RARITY_THEME[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveView({ type: 'rarity', rarity: key })}
                      className="p-4 rounded-xl transition-all hover:-translate-y-0.5 text-left flex items-center justify-between gap-2 group cursor-pointer"
                      style={{
                        background: theme.bg,
                        border: `2px solid ${theme.border}`,
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />
                        <div className="min-w-0">
                          <div
                            className="text-sm font-bold truncate"
                            style={{ color: '#0f172a' }}
                          >
                            {label}
                          </div>
                          <div
                            className="text-xs font-medium tabular-nums"
                            style={{ color: theme.subtext }}
                          >
                            {count} vật phẩm
                          </div>
                        </div>
                      </div>
                      <ChevronRight
                        className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                        style={{ color: theme.accent }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="py-14 text-center space-y-2">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Chưa có vật phẩm nào trong mục này
            </p>
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="btn-primary mt-2"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm vật phẩm</span>
            </button>
          </div>
        ) : (
          /* B. KHUNG HIỂN THỊ ITEMS: Ô vuông nhỏ 92x92px, xếp sát nhau cách 4px, nhiều vật phẩm trên mỗi hàng */
          <div
            className="grid pt-1"
            style={{
              gridTemplateColumns: 'repeat(auto-fill, 96px)',
              columnGap: '4px',
              rowGap: '12px',
            }}
          >
            {displayedItems.map((item) => {
              const imgKey = `${item.id}_${item.imageUrl || ''}`;
              const hasImage = Boolean(
                item.imageUrl && item.imageUrl.trim() !== '' && !brokenImages[imgKey]
              );
              const theme = RARITY_THEME[item.rarity] || RARITY_THEME.common;

              return (
                <div
                  key={item.id}
                  className="group flex flex-col items-center text-center w-[96px]"
                  style={{ opacity: item.isActive ? 1 : 0.45 }}
                >
                  {/* Ô vuông nhỏ (92x92px) lớn hơn item 1 chút + nền & viền 2px theo độ hiếm */}
                  <div
                    className="relative w-[92px] h-[92px] rounded-xl p-1.5 flex items-center justify-center transition-transform duration-150 group-hover:-translate-y-0.5"
                    style={{
                      background: theme.bg,
                      border: `2px solid ${theme.border}`,
                    }}
                  >
                    {/* Nút Sửa / Xóa gọn nhẹ ở góc trên phải */}
                    <div className="absolute -top-2 -right-2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity z-10">
                      <button
                        type="button"
                        onClick={() => handleOpenModal(item)}
                        className="p-1 rounded-full bg-white border border-[var(--border-color)] shadow-sm transition-colors cursor-pointer"
                        style={{ color: theme.accent }}
                        title="Sửa vật phẩm"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id, item.name)}
                        className="p-1 rounded-full bg-white border border-[var(--border-color)] shadow-sm text-slate-600 hover:text-red-600 transition-colors cursor-pointer"
                        title="Xóa vật phẩm"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    <Link
                      href={`/items/${encodeURIComponent(item.id)}`}
                      className="w-full h-full flex items-center justify-center"
                      title={`Xem chi tiết ${item.name}`}
                    >
                      {hasImage ? (
                        <img
                          src={withCacheBust(item.imageUrl, imgVersion)}
                          alt={item.name}
                          className="w-full h-full object-contain mix-blend-multiply transition-transform duration-150 group-hover:scale-105"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [imgKey]: true }))
                          }
                        />
                      ) : (
                        <ImageIcon className="w-8 h-8 opacity-45" style={{ color: theme.accent }} />
                      )}
                    </Link>
                  </div>

                  {/* Tên vật phẩm nằm gọn bên dưới ô vuông, bấm dẫn sang trang chi tiết */}
                  <Link
                    href={`/items/${encodeURIComponent(item.id)}`}
                    className="mt-1.5 text-[12px] font-semibold text-[var(--text-primary)] hover:text-blue-600 leading-tight line-clamp-2 w-full px-0.5 transition-colors"
                  >
                    {item.name}
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Modal Thêm / Chỉnh Sửa Vật Phẩm */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2 className="modal-title">
                <Gift className="w-4 h-4 text-blue-600" />
                <span>{editingItem ? 'Chỉnh sửa vật phẩm' : 'Thêm vật phẩm'}</span>
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="btn-icon-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label flex items-center justify-between gap-2">
                      <span>Mã vật phẩm (ID)</span>
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--text-muted)]">
                        <Lock className="w-3 h-3" />
                        {editingItem ? 'Cố định' : 'Hệ thống tự tạo'}
                      </span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        readOnly
                        disabled
                        value={formData.id || ''}
                        className="form-input font-mono flex-1 select-all"
                        style={{
                          backgroundColor: 'var(--bg-page)',
                          color: 'var(--text-secondary)',
                          cursor: 'not-allowed',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (formData.id && navigator.clipboard) {
                            navigator.clipboard.writeText(formData.id);
                            showToast(`Đã sao chép mã "${formData.id}"`);
                          }
                        }}
                        className="btn-secondary shrink-0 px-2.5"
                        title="Sao chép mã ID (để đặt tên file ảnh <ID>.png)"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Độ hiếm</label>
                    <select
                      value={formData.rarity || 'common'}
                      onChange={(e) => {
                        const nextRarity = e.target.value as ItemData['rarity'];
                        const curRegion = formData.regionId || 'GLOBAL';
                        setFormData((prev) => ({
                          ...prev,
                          rarity: nextRarity,
                          id: editingItem
                            ? prev.id
                            : generateAutoItemId(
                                curRegion,
                                nextRarity,
                                items.map((it) => it.id)
                              ),
                        }));
                      }}
                      className="form-select"
                    >
                      <option value="common">Thường</option>
                      <option value="rare">Hiếm</option>
                      <option value="epic">Sử thi</option>
                      <option value="legendary">Huyền thoại</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Tên vật phẩm</label>
                  <input
                    type="text"
                    required
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="form-input"
                    placeholder="VD: Gỗ Thông Thô"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Phạm vi / Khu vực</label>
                    <select
                      value={formData.regionId || 'GLOBAL'}
                      onChange={(e) => {
                        const regId = e.target.value;
                        const curRarity = (formData.rarity as ItemData['rarity']) || 'common';
                        setFormData((prev) => ({
                          ...prev,
                          regionId: regId,
                          regionName: getRegionName(regId),
                          category: regId === 'GLOBAL' ? 'universal' : 'heritage',
                          district:
                            regId === 'GLOBAL'
                              ? 'Mọi địa điểm'
                              : prev.district === 'Mọi địa điểm'
                              ? 'Trung tâm'
                              : prev.district,
                          id: editingItem
                            ? prev.id
                            : generateAutoItemId(
                                regId,
                                curRarity,
                                items.map((it) => it.id)
                              ),
                        }));
                      }}
                      className="form-select"
                    >
                      {regions.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Quận / Huyện / Xã</label>
                    <input
                      type="text"
                      required
                      value={formData.district || ''}
                      onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Mô tả</label>
                  <textarea
                    rows={2}
                    value={formData.historicalLore || ''}
                    onChange={(e) => setFormData({ ...formData, historicalLore: e.target.value })}
                    className="form-textarea"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Đặc quyền trong game</label>
                  <input
                    type="text"
                    value={formData.gamePerk || ''}
                    onChange={(e) => setFormData({ ...formData, gamePerk: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">URL ảnh (để trống sẽ tự lấy theo ID: {formData.id || '<ID>'}.png)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={formData.imageUrl || ''}
                      onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                      className="form-input flex-1 font-mono"
                      placeholder={`Tự động: .../game-assets/items/${formData.id || 'UNI_TH_01'}.png`}
                    />
                    <label className="btn-secondary cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingSingleAsset ? 'Đang tải...' : 'Chọn file'}</span>
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,.svg,.glb,.gltf"
                        className="hidden"
                        onChange={handleUploadSingleAsset}
                      />
                    </label>
                  </div>
                  {formData.imageUrl && (
                    <div className="mt-2 flex items-center gap-2.5 p-2 rounded-md bg-[var(--bg-page)]">
                      <img
                        src={withCacheBust(formData.imageUrl, imgVersion)}
                        alt="Preview"
                        className="w-10 h-10 object-contain"
                      />
                      <span className="text-[11px] font-mono text-[var(--text-muted)] truncate flex-1">
                        {formData.imageUrl}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, imageUrl: '' })}
                        className="text-[11px] text-red-600 font-medium"
                      >
                        Xóa URL
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-secondary cursor-pointer"
                >
                  Hủy
                </button>
                <button type="submit" className="btn-primary cursor-pointer">
                  {editingItem ? 'Lưu thay đổi' : 'Thêm vật phẩm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Ngăn kéo Khung Chat AI */}
      <AIPromptStudioDrawer
        isOpen={isAIDrawerOpen}
        mode="item"
        context={{
          regionId: activeView.type === 'region' ? activeView.regionId : 'HCM',
          regionName:
            activeView.type === 'region'
              ? getRegionName(activeView.regionId)
              : 'Hồ Chí Minh',
        }}
        onClose={() => setIsAIDrawerOpen(false)}
        onApproveItem={handleApproveAIItem}
      />

      {/* 6. Modal Tải vật phẩm từ thư mục */}
      <FolderImportModal
        isOpen={isFolderImportOpen}
        onClose={() => setIsFolderImportOpen(false)}
        onImportItems={handleImportFromFolder}
      />
    </div>
  );
}
