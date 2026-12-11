'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  X,
  Sparkles,
  Box,
  HelpCircle,
  RefreshCw,
  Loader2,
  Radar,
  Trash2,
  RotateCcw,
  Check,
  Navigation,
} from 'lucide-react';
import { AIPromptStudioDrawer } from '../../components/ai/AIPromptStudioDrawer';
import { AIDraftQuest } from '../../lib/ai/guardrails';
import type { PublicLocationRecord } from '../api/admin/locations/route';
import type { OsmCandidatePoi } from '../api/admin/locations/osm-scan/route';

interface ProvincePreset {
  code: string;
  name: string;
  districts: { name: string; lat: number; lng: number }[];
}

const PROVINCE_PRESETS: ProvincePreset[] = [
  {
    code: 'HCM',
    name: 'TP. Hồ Chí Minh',
    districts: [
      { name: 'Quận 1', lat: 10.7756, lng: 106.7004 },
      { name: 'Quận 3', lat: 10.7844, lng: 106.6844 },
      { name: 'Quận 5', lat: 10.754, lng: 106.6634 },
      { name: 'Quận 7', lat: 10.734, lng: 106.7218 },
      { name: 'Quận Bình Thạnh', lat: 10.8038, lng: 106.7091 },
      { name: 'TP. Thủ Đức', lat: 10.8494, lng: 106.7537 },
      { name: 'Huyện Củ Chi', lat: 11.1448, lng: 106.4632 },
    ],
  },
  {
    code: 'BINH_DUONG',
    name: 'Tỉnh Bình Dương',
    districts: [
      { name: 'TP. Thủ Dầu Một', lat: 10.9805, lng: 106.6534 },
      { name: 'TP. Thuận An', lat: 10.9125, lng: 106.698 },
      { name: 'TP. Dĩ An', lat: 10.9068, lng: 106.7694 },
      { name: 'TP. Tân Uyên', lat: 11.025, lng: 106.752 },
      { name: 'TP. Bến Cát', lat: 11.1462, lng: 106.5281 },
    ],
  },
  {
    code: 'DONG_NAI',
    name: 'Tỉnh Đồng Nai',
    districts: [
      { name: 'TP. Biên Hòa', lat: 10.9574, lng: 106.8427 },
      { name: 'TP. Long Khánh', lat: 10.9355, lng: 107.2432 },
      { name: 'Huyện Long Thành', lat: 10.7852, lng: 106.9522 },
      { name: 'Huyện Nhơn Trạch', lat: 10.7014, lng: 106.8856 },
    ],
  },
];

const CHEST_LABELS: Record<string, string> = {
  CHEST_WOOD: 'Rương Gỗ',
  CHEST_SILVER: 'Rương Bạc',
  CHEST_GOLD: 'Rương Vàng',
  CHEST_ANCIENT_TREE: 'Rương Cổ Thụ',
};

export default function LocationsPage() {
  const [locations, setLocations] = useState<PublicLocationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dataSource, setDataSource] = useState<'supabase' | 'fallback'>('fallback');

  // Bộ lọc phân cấp cho Admin: Tỉnh/TP -> Khu vực/Quận + Loại + Trạng thái + Tìm kiếm
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'pending'>('all');
  const [search, setSearch] = useState('');

  // Checkbox hàng loạt
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal Quét OSM theo bán kính (1-5 km)
  const [isOsmModalOpen, setIsOsmModalOpen] = useState(false);
  const [osmProvince, setOsmProvince] = useState<string>('HCM');
  const [osmDistrict, setOsmDistrict] = useState<string>('Quận 1');
  const [osmLat, setOsmLat] = useState<number>(10.7756);
  const [osmLng, setOsmLng] = useState<number>(106.7004);
  const [osmRadiusKm, setOsmRadiusKm] = useState<number>(3);
  const [isScanningOsm, setIsScanningOsm] = useState(false);
  const [osmError, setOsmError] = useState<string | null>(null);
  const [osmResults, setOsmResults] = useState<OsmCandidatePoi[]>([]);
  const [selectedOsmIds, setSelectedOsmIds] = useState<string[]>([]);
  const [isImportingOsm, setIsImportingOsm] = useState(false);

  // Modal Thả Rương
  const [chestModalLoc, setChestModalLoc] = useState<PublicLocationRecord | null>(null);
  const [selectedChestType, setSelectedChestType] = useState<string>('CHEST_WOOD');

  // Modal Gắn Câu Hỏi
  const [questModalLoc, setQuestModalLoc] = useState<PublicLocationRecord | null>(null);
  const [questTitle, setQuestTitle] = useState('');
  const [questType, setQuestType] = useState<
    'ai_camera_ocr' | 'ai_camera_scene' | 'trivia_history' | 'doraemon_chain'
  >('ai_camera_ocr');

  // Modal Thêm Địa Điểm Công Cộng Mới
  const [isAddPlaceOpen, setIsAddPlaceOpen] = useState(false);
  const [newPlace, setNewPlace] = useState({
    name: '',
    provinceCode: 'HCM',
    district: 'Quận 1',
    category: 'Công viên công cộng',
    address: '',
    description: '',
    lat: 10.7756,
    lng: 106.7004,
  });

  // AI Quest Drawer
  const [isAIQuestDrawerOpen, setIsAIQuestDrawerOpen] = useState(false);
  const [aiQuestTargetLoc, setAiQuestTargetLoc] = useState<PublicLocationRecord | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchLocations = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await fetch('/api/admin/locations', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.locations)) {
        setLocations(data.locations);
        setDataSource(data.source === 'supabase' ? 'supabase' : 'fallback');
      }
    } catch {
      showToast('Không thể tải danh sách địa điểm từ máy chủ.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  // Danh sách Tỉnh/TP động (gộp preset + dữ liệu thực tế từ DB)
  const provinceOptions = useMemo(() => {
    const map = new Map<string, string>();
    PROVINCE_PRESETS.forEach((p) => map.set(p.code, p.name));
    locations.forEach((l) => {
      if (l.provinceCode && !map.has(l.provinceCode)) {
        map.set(l.provinceCode, l.provinceName || l.provinceCode);
      }
    });
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [locations]);

  // Danh sách Quận/Huyện động theo Tỉnh đang chọn
  const districtOptions = useMemo(() => {
    if (selectedProvince === 'all') return [];
    const set = new Set<string>();
    const preset = PROVINCE_PRESETS.find((p) => p.code === selectedProvince);
    preset?.districts.forEach((d) => set.add(d.name));
    locations
      .filter((l) => l.provinceCode === selectedProvince)
      .forEach((l) => {
        if (l.district) set.add(l.district);
      });
    return Array.from(set);
  }, [locations, selectedProvince]);

  // Danh sách loại địa điểm động
  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    locations.forEach((l) => {
      if (l.category) set.add(l.category);
    });
    return Array.from(set).sort();
  }, [locations]);

  // Đếm theo ngữ cảnh Tỉnh + Quận hiện tại
  const scopeLocations = useMemo(() => {
    return locations.filter((loc) => {
      if (selectedProvince !== 'all' && loc.provinceCode !== selectedProvince) return false;
      if (selectedDistrict !== 'all' && loc.district !== selectedDistrict) return false;
      return true;
    });
  }, [locations, selectedProvince, selectedDistrict]);

  // Danh sách sau khi áp dụng toàn bộ bộ lọc
  const filteredLocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopeLocations.filter((loc) => {
      if (statusFilter === 'approved' && !loc.isApproved) return false;
      if (statusFilter === 'pending' && loc.isApproved) return false;
      if (selectedCategory !== 'all' && loc.category !== selectedCategory) return false;
      if (q) {
        return (
          loc.name.toLowerCase().includes(q) ||
          loc.district.toLowerCase().includes(q) ||
          loc.address.toLowerCase().includes(q) ||
          loc.provinceName.toLowerCase().includes(q) ||
          loc.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [scopeLocations, statusFilter, selectedCategory, search]);

  const hasActiveFilters =
    selectedProvince !== 'all' ||
    selectedDistrict !== 'all' ||
    selectedCategory !== 'all' ||
    statusFilter !== 'all' ||
    search.trim().length > 0;

  const stats = useMemo(() => {
    const total = scopeLocations.length;
    const approved = scopeLocations.filter((l) => l.isApproved).length;
    const pending = total - approved;
    const withChest = scopeLocations.filter((l) => Boolean(l.currentChestType)).length;
    const fromOsm = scopeLocations.filter((l) => l.source === 'osm').length;
    return { total, approved, pending, withChest, fromOsm };
  }, [scopeLocations]);

  // Checkbox selection helpers
  const allVisibleSelected =
    filteredLocations.length > 0 &&
    filteredLocations.every((l) => selectedIds.includes(l.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      const visible = new Set(filteredLocations.map((l) => l.id));
      setSelectedIds((prev) => prev.filter((id) => !visible.has(id)));
    } else {
      const next = new Set(selectedIds);
      filteredLocations.forEach((l) => next.add(l.id));
      setSelectedIds(Array.from(next));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
    );
  };

  // Actions: Approve / Pause / Delete
  const handleBulkApprove = async (ids: string[], approve: boolean) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    setLocations((prev) =>
      prev.map((l) => (idSet.has(l.id) ? { ...l, isApproved: approve } : l))
    );
    const res = await fetch('/api/admin/locations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, isApproved: approve }),
    });
    const data = await res.json().catch(() => ({}));
    setSelectedIds([]);
    showToast(
      approve
        ? `Đã duyệt ${ids.length} địa điểm${data.synced ? ' trên Supabase' : ''}`
        : `Đã tạm ẩn ${ids.length} địa điểm${data.synced ? ' trên Supabase' : ''}`
    );
  };

  const handleBulkDelete = async (ids: string[]) => {
    if (ids.length === 0) return;
    if (!confirm(`Bạn có chắc muốn xóa vĩnh viễn ${ids.length} địa điểm đã chọn?`)) return;
    const idSet = new Set(ids);
    setLocations((prev) => prev.filter((l) => !idSet.has(l.id)));
    setSelectedIds((prev) => prev.filter((id) => !idSet.has(id)));
    const res = await fetch('/api/admin/locations', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    });
    const data = await res.json().catch(() => ({}));
    showToast(
      data.synced
        ? `Đã xóa ${ids.length} địa điểm khỏi Supabase`
        : `Đã gỡ ${ids.length} địa điểm trên giao diện`
    );
  };

  const handleConfirmDropChest = async () => {
    if (!chestModalLoc) return;
    const targetId = chestModalLoc.id;
    const targetName = chestModalLoc.name;
    setLocations((prev) =>
      prev.map((l) =>
        l.id === targetId
          ? { ...l, currentChestType: selectedChestType, isApproved: true }
          : l
      )
    );
    setChestModalLoc(null);
    await fetch('/api/admin/locations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: targetId,
        currentChestType: selectedChestType,
        isApproved: true,
      }),
    });
    showToast(`Đã thả ${CHEST_LABELS[selectedChestType] || selectedChestType} tại "${targetName}"`);
  };

  const handleConfirmAttachQuest = async () => {
    if (!questModalLoc || !questTitle.trim()) return;
    const targetId = questModalLoc.id;
    const targetName = questModalLoc.name;
    setLocations((prev) =>
      prev.map((l) =>
        l.id === targetId
          ? { ...l, attachedQuestTitle: questTitle.trim(), attachedQuestType: questType }
          : l
      )
    );
    setQuestModalLoc(null);
    await fetch('/api/admin/locations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: targetId,
        attachedQuestTitle: questTitle.trim(),
        attachedQuestType: questType,
      }),
    });
    showToast(`Đã gắn thử thách vào "${targetName}"`);
  };

  const handleApproveAIQuest = async (draft: AIDraftQuest) => {
    const target = aiQuestTargetLoc || filteredLocations[0];
    if (!target) {
      showToast(`Đã duyệt câu đố "${draft.title}" (+${draft.expReward} EXP)`);
      return;
    }
    const questText = `${draft.title} (+${draft.expReward} EXP)`;
    setLocations((prev) =>
      prev.map((l) =>
        l.id === target.id
          ? { ...l, attachedQuestTitle: questText, attachedQuestType: draft.questType }
          : l
      )
    );
    await fetch('/api/admin/locations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: target.id,
        attachedQuestTitle: questText,
        attachedQuestType: draft.questType,
      }),
    });
    showToast(`Đã gắn câu đố AI "${draft.title}" vào "${target.name}"`);
  };

  const handleAddNewPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlace.name.trim()) return;
    const provName =
      provinceOptions.find((p) => p.code === newPlace.provinceCode)?.name || newPlace.provinceCode;

    const loc: PublicLocationRecord = {
      id: `LOC_${newPlace.provinceCode}_${Date.now().toString().slice(-4)}`,
      name: newPlace.name.trim(),
      provinceCode: newPlace.provinceCode,
      provinceName: provName,
      district: newPlace.district.trim() || 'Trung tâm',
      category: newPlace.category,
      address: newPlace.address.trim(),
      lat: Number(newPlace.lat) || 10.7756,
      lng: Number(newPlace.lng) || 106.7004,
      isApproved: true,
      description: newPlace.description.trim(),
      source: 'admin',
      suggestedBy: 'Admin Hệ Thống',
    };

    setLocations((prev) => [loc, ...prev]);
    setIsAddPlaceOpen(false);
    setNewPlace((prev) => ({ ...prev, name: '', address: '', description: '' }));
    const res = await fetch('/api/admin/locations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loc),
    });
    showToast(
      res.ok
        ? `Đã thêm "${loc.name}" lên Supabase`
        : `Đã thêm "${loc.name}" trên giao diện`
    );
  };

  // OSM Scanner Handlers
  const openOsmModal = () => {
    const targetProv = selectedProvince !== 'all' ? selectedProvince : 'HCM';
    const preset = PROVINCE_PRESETS.find((p) => p.code === targetProv) || PROVINCE_PRESETS[0];
    const distPreset =
      preset.districts.find((d) => d.name === selectedDistrict) || preset.districts[0];

    setOsmProvince(preset.code);
    setOsmDistrict(distPreset.name);
    setOsmLat(distPreset.lat);
    setOsmLng(distPreset.lng);
    setOsmError(null);
    setOsmResults([]);
    setSelectedOsmIds([]);
    setIsOsmModalOpen(true);
  };

  const handleScanOsm = async () => {
    setIsScanningOsm(true);
    setOsmError(null);
    setOsmResults([]);
    setSelectedOsmIds([]);
    try {
      const res = await fetch('/api/admin/locations/osm-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: osmLat,
          lng: osmLng,
          radiusKm: osmRadiusKm,
          district: osmDistrict,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Quét OSM thất bại.');
      }
      const pois: OsmCandidatePoi[] = Array.isArray(data.pois) ? data.pois : [];
      setOsmResults(pois);
      if (pois.length === 0) {
        setOsmError('Không tìm thấy địa điểm công cộng có tên trong bán kính này. Hãy thử tăng lên 5 km.');
      }
    } catch (err) {
      setOsmError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsScanningOsm(false);
    }
  };

  const existingOsmIds = useMemo(
    () => new Set(locations.map((l) => l.osmId).filter(Boolean)),
    [locations]
  );
  const existingNames = useMemo(
    () => new Set(locations.map((l) => l.name.trim().toLowerCase())),
    [locations]
  );

  const handleImportOsmSelected = async (approveImmediately: boolean) => {
    const picked = osmResults.filter((p) => selectedOsmIds.includes(p.osmId));
    if (picked.length === 0) return;
    setIsImportingOsm(true);

    const provName =
      provinceOptions.find((p) => p.code === osmProvince)?.name || osmProvince;
    const newRecords: PublicLocationRecord[] = picked.map((p) => ({
      id: p.osmId,
      osmId: p.osmId,
      name: p.name,
      provinceCode: osmProvince,
      provinceName: provName,
      district: osmDistrict || 'Trung tâm',
      category: p.category,
      address: p.address,
      lat: p.lat,
      lng: p.lng,
      isApproved: approveImmediately,
      description: `Địa điểm công cộng quét từ OpenStreetMap (${p.tagsSummary || p.category}).`,
      source: 'osm',
      suggestedBy: `Quét OSM (${osmRadiusKm} km)`,
    }));

    try {
      const res = await fetch('/api/admin/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locations: newRecords }),
      });
      setLocations((prev) => {
        const existing = new Set(prev.map((l) => l.id));
        const uniqueNew = newRecords.filter((n) => !existing.has(n.id));
        return [...uniqueNew, ...prev];
      });
      setSelectedProvince(osmProvince);
      setSelectedDistrict(osmDistrict);
      setIsOsmModalOpen(false);
      showToast(
        res.ok
          ? `Đã nhập ${newRecords.length} địa điểm từ OSM vào Supabase`
          : `Đã nhập ${newRecords.length} địa điểm từ OSM vào danh sách`
      );
    } finally {
      setIsImportingOsm(false);
    }
  };

  const currentOsmProvincePreset =
    PROVINCE_PRESETS.find((p) => p.code === osmProvince) || PROVINCE_PRESETS[0];

  const currentAddProvincePreset =
    PROVINCE_PRESETS.find((p) => p.code === newPlace.provinceCode) || PROVINCE_PRESETS[0];

  return (
    <div className="page-container" style={{ gap: '20px' }}>
      {/* Toast Notification */}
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

      {/* =================================================================
          TẦNG 1: TIÊU ĐỀ + HÀNH ĐỘNG CHÍNH + ĐƯỜNG LINE 100%
          ================================================================= */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <h1 className="page-title">Quản lý địa điểm</h1>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => fetchLocations()}
              className="btn-secondary cursor-pointer"
              title="Tải lại từ Supabase"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>

            <button
              type="button"
              onClick={openOsmModal}
              className="btn-secondary cursor-pointer"
            >
              <Radar className="w-3.5 h-3.5 text-emerald-600" />
              <span>Quét OSM (3–5 km)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAiQuestTargetLoc(filteredLocations[0] || null);
                setIsAIQuestDrawerOpen(true);
              }}
              className="btn-secondary cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Tạo câu hỏi AI</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const provCode = selectedProvince !== 'all' ? selectedProvince : 'HCM';
                const preset =
                  PROVINCE_PRESETS.find((p) => p.code === provCode) || PROVINCE_PRESETS[0];
                const dist =
                  selectedDistrict !== 'all' ? selectedDistrict : preset.districts[0].name;
                const dPreset =
                  preset.districts.find((d) => d.name === dist) || preset.districts[0];
                setNewPlace({
                  name: '',
                  provinceCode: provCode,
                  district: dist,
                  category: 'Công viên công cộng',
                  address: '',
                  description: '',
                  lat: dPreset.lat,
                  lng: dPreset.lng,
                });
                setIsAddPlaceOpen(true);
              }}
              className="btn-primary cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm địa điểm</span>
            </button>
          </div>
        </div>

        <div className="w-full h-px bg-[var(--border-color)]" />
      </div>

      {/* =================================================================
          TẦNG 2: THỐNG KÊ PHẲNG KHÔNG BORDER + ĐƯỜNG LINE 50% CĂN GIỮA
          ================================================================= */}
      <section className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 py-1">
            <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Tổng địa điểm{selectedProvince !== 'all' ? ` · ${provinceOptions.find((p) => p.code === selectedProvince)?.name}` : ''}
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-4xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                {stats.total}
              </span>
              {selectedDistrict !== 'all' && (
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  tại {selectedDistrict}
                </span>
              )}
            </div>
          </div>

          <div className="hidden lg:flex lg:col-span-1 justify-center items-center h-full">
            <div className="w-px h-12 bg-[var(--border-color)]" />
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <div className="text-xs text-[var(--text-muted)]">Đã duyệt</div>
              <div className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums">
                {stats.approved}
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)]">Chờ duyệt</div>
              <div className="mt-1 text-2xl font-bold text-amber-600 tabular-nums">
                {stats.pending}
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)]">Đang có rương</div>
              <div className="mt-1 text-2xl font-bold text-blue-600 tabular-nums">
                {stats.withChest}
              </div>
            </div>

            <div>
              <div className="text-xs text-[var(--text-muted)]">Quét từ OSM</div>
              <div className="mt-1 text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {stats.fromOsm}
              </div>
            </div>
          </div>
        </div>

        <div className="w-1/2 mx-auto h-px bg-[var(--border-color)]" />
      </section>

      {/* =================================================================
          TẦNG 3: BỘ LỌC PHÂN CẤP CHO ADMIN (TỈNH/TP → KHU VỰC/QUẬN)
          ================================================================= */}
      <div className="surface-panel">
        <div className="p-3.5 border-b border-[var(--border-color)] space-y-3">
          {/* Hàng 1: Tỉnh/TP → Khu vực/Quận + Loại địa điểm + Tìm kiếm */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Bước 1: Chọn Tỉnh / Thành phố */}
            <select
              value={selectedProvince}
              onChange={(e) => {
                setSelectedProvince(e.target.value);
                setSelectedDistrict('all');
                setSelectedIds([]);
              }}
              className="filter-select"
              style={{ minWidth: '175px', padding: '7px 11px', fontWeight: 600 }}
              aria-label="Lọc theo Tỉnh/Thành phố"
            >
              <option value="all">Tất cả Tỉnh / TP ({locations.length})</option>
              {provinceOptions.map((prov) => {
                const count = locations.filter((l) => l.provinceCode === prov.code).length;
                return (
                  <option key={prov.code} value={prov.code}>
                    {prov.name} ({count})
                  </option>
                );
              })}
            </select>

            {/* Bước 2: Chọn Khu vực / Quận / Huyện thuộc Tỉnh đã chọn */}
            <select
              value={selectedDistrict}
              disabled={selectedProvince === 'all'}
              onChange={(e) => {
                setSelectedDistrict(e.target.value);
                setSelectedIds([]);
              }}
              className="filter-select disabled:opacity-50"
              style={{ minWidth: '175px', padding: '7px 11px' }}
              aria-label="Lọc theo Khu vực / Quận"
            >
              <option value="all">
                {selectedProvince === 'all' ? 'Chọn Tỉnh/TP trước...' : 'Tất cả Quận / Huyện'}
              </option>
              {districtOptions.map((dist) => {
                const count = locations.filter(
                  (l) => l.provinceCode === selectedProvince && l.district === dist
                ).length;
                return (
                  <option key={dist} value={dist}>
                    {dist} ({count})
                  </option>
                );
              })}
            </select>

            {/* Bước 3: Lọc loại địa điểm */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="filter-select"
              style={{ minWidth: '165px', padding: '7px 11px' }}
              aria-label="Lọc theo loại địa điểm"
            >
              <option value="all">Tất cả loại địa điểm</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Ô tìm kiếm */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="filter-input-icon" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên địa điểm, đường, quận..."
                className="filter-input"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedProvince('all');
                  setSelectedDistrict('all');
                  setSelectedCategory('all');
                  setStatusFilter('all');
                  setSearch('');
                }}
                className="btn-secondary cursor-pointer text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>

          {/* Hàng 2: Tab Trạng thái + Chip chọn nhanh Quận/Huyện */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-[var(--border-subtle)]">
            <div className="segment-group" role="tablist">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`segment-btn tabular-nums ${statusFilter === 'all' ? 'active' : ''}`}
              >
                Tất cả ({stats.total})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('approved')}
                className={`segment-btn tabular-nums ${statusFilter === 'approved' ? 'active' : ''}`}
              >
                Đã duyệt ({stats.approved})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('pending')}
                className={`segment-btn tabular-nums ${statusFilter === 'pending' ? 'active' : ''}`}
              >
                Chờ duyệt ({stats.pending})
              </button>
            </div>

            {/* Chip chọn nhanh Quận/Huyện khi đã chọn Tỉnh/TP */}
            {selectedProvince !== 'all' && districtOptions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedDistrict('all')}
                  className="px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors tabular-nums cursor-pointer"
                  style={
                    selectedDistrict === 'all'
                      ? {
                          backgroundColor: 'var(--brand-blue-soft)',
                          color: 'var(--brand-blue)',
                          border: '1px solid var(--sidebar-active-border)',
                          fontWeight: 600,
                        }
                      : {
                          backgroundColor: 'var(--bg-page)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-color)',
                        }
                  }
                >
                  Tất cả ({locations.filter((l) => l.provinceCode === selectedProvince).length})
                </button>
                {districtOptions.map((dist) => {
                  const active = selectedDistrict === dist;
                  const count = locations.filter(
                    (l) => l.provinceCode === selectedProvince && l.district === dist
                  ).length;
                  return (
                    <button
                      key={dist}
                      type="button"
                      onClick={() => setSelectedDistrict(dist)}
                      className="px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors tabular-nums cursor-pointer"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--brand-blue-soft)',
                              color: 'var(--brand-blue)',
                              border: '1px solid var(--sidebar-active-border)',
                              fontWeight: 600,
                            }
                          : {
                              backgroundColor: 'var(--bg-page)',
                              color: 'var(--text-secondary)',
                              border: '1px solid var(--border-color)',
                            }
                      }
                    >
                      {dist} ({count})
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div
            className="px-4 py-2.5 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ backgroundColor: 'var(--brand-blue-soft)' }}
          >
            <span className="font-semibold text-blue-700 dark:text-blue-300 tabular-nums">
              Đã chọn {selectedIds.length} địa điểm
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleBulkApprove(selectedIds, true)}
                className="triage-mini-btn cursor-pointer"
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                <span>Duyệt hàng loạt</span>
              </button>
              <button
                type="button"
                onClick={() => handleBulkApprove(selectedIds, false)}
                className="triage-mini-btn cursor-pointer"
              >
                <Clock className="w-3 h-3 text-amber-600" />
                <span>Tạm ẩn</span>
              </button>
              <button
                type="button"
                onClick={() => handleBulkDelete(selectedIds)}
                className="triage-mini-btn danger cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Xóa vĩnh viễn</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-[11.5px] text-[var(--text-muted)] ml-1 cursor-pointer"
              >
                Bỏ chọn
              </button>
            </div>
          </div>
        )}

        {/* =================================================================
            TẦNG 4: BẢNG ĐỊA ĐIỂM CÔNG CỘNG
            ================================================================= */}
        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center text-xs text-[var(--text-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600 mb-2" />
            <span>Đang tải danh sách địa điểm...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-page)] text-[11.5px] font-semibold text-[var(--text-muted)]">
                  <th className="py-2.5 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      className="cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3">Địa điểm &amp; Phân loại</th>
                  <th className="py-2.5 px-3">Tỉnh/TP · Khu vực</th>
                  <th className="py-2.5 px-3">Tọa độ GPS</th>
                  <th className="py-2.5 px-3">Rương &amp; Thử thách</th>
                  <th className="py-2.5 px-3">Trạng thái</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[13px]">
                {filteredLocations.map((loc) => {
                  const isChecked = selectedIds.includes(loc.id);
                  return (
                    <tr
                      key={loc.id}
                      className={`transition-colors ${
                        isChecked ? 'bg-[var(--brand-blue-soft)]' : 'hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(loc.id)}
                          className="cursor-pointer"
                        />
                      </td>

                      <td className="py-3 px-3 max-w-[290px]">
                        <div className="font-semibold text-[var(--text-primary)] leading-snug">
                          {loc.name}
                        </div>
                        <div className="mt-0.5 flex items-center flex-wrap gap-1.5 text-[11px] text-[var(--text-muted)]">
                          <span>{loc.category}</span>
                          {loc.source === 'osm' && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-700 font-semibold">
                              OSM
                            </span>
                          )}
                          {loc.source === 'community' && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-700 font-semibold">
                              Cộng đồng
                            </span>
                          )}
                        </div>
                        {loc.address && (
                          <div className="text-[11px] text-[var(--text-light)] truncate mt-0.5">
                            {loc.address}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-xs font-medium text-[var(--text-primary)]">
                          {loc.district}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {loc.provinceName}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=16/${loc.lat}/${loc.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11.5px] font-mono text-[var(--text-secondary)] hover:text-blue-600 tabular-nums"
                          title="Mở vị trí trên OpenStreetMap"
                        >
                          <Navigation className="w-3 h-3 text-[var(--text-light)]" />
                          {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
                        </a>
                      </td>

                      <td className="py-3 px-3 max-w-[210px]">
                        <div className="flex flex-col gap-1">
                          {loc.currentChestType ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                              <Box className="w-3 h-3" />
                              {CHEST_LABELS[loc.currentChestType] || loc.currentChestType}
                            </span>
                          ) : (
                            <span className="text-[11px] text-[var(--text-light)]">Chưa thả rương</span>
                          )}
                          {loc.attachedQuestTitle && (
                            <span className="text-[11px] text-blue-600 truncate" title={loc.attachedQuestTitle}>
                              • {loc.attachedQuestTitle}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {loc.isApproved ? (
                          <span className="status-badge-approved">Đã duyệt</span>
                        ) : (
                          <span className="status-badge-pending">Chờ duyệt</span>
                        )}
                      </td>

                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleBulkApprove([loc.id], !loc.isApproved)}
                            className="btn-icon-subtle cursor-pointer"
                            title={loc.isApproved ? 'Tạm ẩn địa điểm' : 'Phê duyệt địa điểm'}
                          >
                            {loc.isApproved ? (
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setChestModalLoc(loc);
                              setSelectedChestType(loc.currentChestType || 'CHEST_WOOD');
                            }}
                            className="btn-icon-subtle cursor-pointer"
                            title="Thả rương tại địa điểm này"
                          >
                            <Box className="w-3.5 h-3.5 text-amber-600" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setQuestModalLoc(loc);
                              setQuestTitle(loc.attachedQuestTitle || '');
                              setQuestType(loc.attachedQuestType || 'ai_camera_ocr');
                            }}
                            className="btn-icon-subtle cursor-pointer"
                            title="Gắn câu hỏi thử thách"
                          >
                            <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleBulkDelete([loc.id])}
                            className="btn-icon-subtle cursor-pointer"
                            title="Xóa địa điểm"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-600" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredLocations.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-12 text-center text-xs text-[var(--text-muted)]"
                    >
                      Không tìm thấy địa điểm nào khớp bộ lọc. Bạn có thể bấm{' '}
                      <strong className="text-[var(--text-primary)]">Quét OSM (3–5 km)</strong> để nạp
                      thêm địa điểm công cộng cho khu vực này.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {dataSource === 'fallback' && (
          <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] text-[11.5px] text-[var(--text-muted)] bg-[var(--bg-page)]">
            Đang hiển thị bộ địa điểm mẫu dự phòng. Chạy Migration{' '}
            <code className="font-mono">050_public_locations_and_osm_filter.sql</code> trên Supabase
            SQL Editor rồi bấm <strong>Làm mới</strong> để đồng bộ dữ liệu thật.
          </div>
        )}
      </div>

      {/* =================================================================
          MODAL QUÉT ĐỊA ĐIỂM CÔNG CỘNG TỪ OPENSTREETMAP (BÁN KÍNH 1–5 KM)
          ================================================================= */}
      {isOsmModalOpen && (
        <div className="modal-overlay">
          <div className="modal-dialog" style={{ maxWidth: '720px' }}>
            <div className="modal-header">
              <h3 className="modal-title">
                <Radar className="w-4 h-4 text-emerald-600" />
                <span>Quét địa điểm công cộng từ OpenStreetMap (OSM)</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsOsmModalOpen(false)}
                className="btn-icon-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="modal-body space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="form-group">
                  <label className="form-label">Tỉnh / Thành phố mục tiêu</label>
                  <select
                    value={osmProvince}
                    onChange={(e) => {
                      const code = e.target.value;
                      const preset =
                        PROVINCE_PRESETS.find((p) => p.code === code) || PROVINCE_PRESETS[0];
                      setOsmProvince(code);
                      setOsmDistrict(preset.districts[0].name);
                      setOsmLat(preset.districts[0].lat);
                      setOsmLng(preset.districts[0].lng);
                    }}
                    className="form-select"
                  >
                    {PROVINCE_PRESETS.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Khu vực / Quận tâm quét</label>
                  <select
                    value={osmDistrict}
                    onChange={(e) => {
                      const dName = e.target.value;
                      const d = currentOsmProvincePreset.districts.find((x) => x.name === dName);
                      setOsmDistrict(dName);
                      if (d) {
                        setOsmLat(d.lat);
                        setOsmLng(d.lng);
                      }
                    }}
                    className="form-select"
                  >
                    {currentOsmProvincePreset.districts.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Bán kính quét (km)</label>
                  <div className="segment-group w-full justify-between">
                    {[1, 3, 5].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setOsmRadiusKm(r)}
                        className={`segment-btn flex-1 ${osmRadiusKm === r ? 'active' : ''}`}
                      >
                        {r} km
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="form-group">
                  <label className="form-label">Vĩ độ (Lat)</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={osmLat}
                    onChange={(e) => setOsmLat(Number(e.target.value))}
                    className="form-input font-mono"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Kinh độ (Lng)</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={osmLng}
                    onChange={(e) => setOsmLng(Number(e.target.value))}
                    className="form-input font-mono"
                  />
                </div>
                <div className="form-group">
                  <button
                    type="button"
                    disabled={isScanningOsm}
                    onClick={handleScanOsm}
                    className="btn-primary w-full justify-center cursor-pointer"
                  >
                    {isScanningOsm ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Radar className="w-3.5 h-3.5" />
                    )}
                    <span>{isScanningOsm ? 'Đang quét OSM...' : 'Bắt đầu quét OSM'}</span>
                  </button>
                </div>
              </div>

              {osmError && (
                <div
                  className="p-2.5 rounded-lg border text-xs"
                  style={{
                    backgroundColor: 'var(--status-danger-bg)',
                    borderColor: 'var(--status-danger-border)',
                    color: 'var(--status-danger)',
                  }}
                >
                  {osmError}
                </div>
              )}

              {osmResults.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Tìm thấy {osmResults.length} địa điểm công cộng (đã chọn {selectedOsmIds.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const importable = osmResults
                          .filter(
                            (p) =>
                              !existingOsmIds.has(p.osmId) &&
                              !existingNames.has(p.name.toLowerCase())
                          )
                          .map((p) => p.osmId);
                        setSelectedOsmIds(
                          selectedOsmIds.length === importable.length ? [] : importable
                        );
                      }}
                      className="text-blue-600 font-medium hover:underline cursor-pointer"
                    >
                      Chọn tất cả địa điểm mới
                    </button>
                  </div>

                  <div className="max-h-64 overflow-y-auto border border-[var(--border-color)] rounded-lg divide-y divide-[var(--border-subtle)]">
                    {osmResults.map((poi) => {
                      const alreadyExists =
                        existingOsmIds.has(poi.osmId) ||
                        existingNames.has(poi.name.toLowerCase());
                      const checked = selectedOsmIds.includes(poi.osmId);

                      return (
                        <label
                          key={poi.osmId}
                          className={`flex items-start gap-2.5 p-2.5 text-xs ${
                            alreadyExists
                              ? 'opacity-50 cursor-not-allowed bg-[var(--bg-page)]'
                              : 'cursor-pointer hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={alreadyExists}
                            checked={checked}
                            onChange={() =>
                              setSelectedOsmIds((prev) =>
                                prev.includes(poi.osmId)
                                  ? prev.filter((id) => id !== poi.osmId)
                                  : [...prev, poi.osmId]
                              )
                            }
                            className="mt-0.5"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--text-primary)] truncate">
                                {poi.name}
                              </span>
                              <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
                                {poi.distanceKm} km
                              </span>
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)]">
                              {poi.category} · {poi.address}
                            </div>
                          </div>
                          {alreadyExists && (
                            <span className="item-id-badge shrink-0">Đã có</span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                onClick={() => setIsOsmModalOpen(false)}
                className="btn-secondary cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={selectedOsmIds.length === 0 || isImportingOsm}
                onClick={() => handleImportOsmSelected(false)}
                className="btn-secondary cursor-pointer disabled:opacity-45"
              >
                Nhập (Chờ duyệt)
              </button>
              <button
                type="button"
                disabled={selectedOsmIds.length === 0 || isImportingOsm}
                onClick={() => handleImportOsmSelected(true)}
                className="btn-primary cursor-pointer disabled:opacity-45"
              >
                {isImportingOsm ? 'Đang nhập...' : `Nhập & Duyệt (${selectedOsmIds.length})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Thả Rương */}
      {chestModalLoc && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h3 className="modal-title">
                <Box className="w-4 h-4 text-amber-500" />
                <span>Thả Rương tại: {chestModalLoc.name}</span>
              </h3>
              <button
                onClick={() => setChestModalLoc(null)}
                className="btn-icon-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="modal-body space-y-2.5">
              <p className="text-xs text-[var(--text-muted)]">
                Tọa độ: {chestModalLoc.lat}, {chestModalLoc.lng} ({chestModalLoc.district})
              </p>

              {[
                { type: 'CHEST_WOOD', name: 'Rương Gỗ Rêu Phong (Thường)', color: '#64748b' },
                { type: 'CHEST_SILVER', name: 'Rương Bạc Viền Đồng (Hiếm)', color: '#7e22ce' },
                { type: 'CHEST_GOLD', name: 'Rương Vàng Hoàng Gia (Sử thi)', color: '#db2777' },
                { type: 'CHEST_ANCIENT_TREE', name: 'Rương Cổ Thụ (Huyền thoại)', color: '#dc2626' },
              ].map((c) => (
                <label
                  key={c.type}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg cursor-pointer"
                  style={{
                    border:
                      selectedChestType === c.type
                        ? '2px solid var(--brand-blue)'
                        : '1px solid var(--border-color)',
                    backgroundColor:
                      selectedChestType === c.type ? 'var(--brand-blue-soft)' : 'var(--bg-page)',
                  }}
                >
                  <span className="text-xs font-bold" style={{ color: c.color }}>
                    {c.name}
                  </span>
                  <input
                    type="radio"
                    name="chestType"
                    value={c.type}
                    checked={selectedChestType === c.type}
                    onChange={() => setSelectedChestType(c.type)}
                  />
                </label>
              ))}
            </div>

            <div className="modal-footer">
              <button
                onClick={() => setChestModalLoc(null)}
                className="btn-secondary cursor-pointer"
              >
                Hủy
              </button>
              <button onClick={handleConfirmDropChest} className="btn-primary cursor-pointer">
                Xác nhận thả rương
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Gắn Câu Hỏi */}
      {questModalLoc && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h3 className="modal-title">
                <HelpCircle className="w-4 h-4 text-blue-600" />
                <span>Gắn câu hỏi thử thách</span>
              </h3>
              <button
                onClick={() => setQuestModalLoc(null)}
                className="btn-icon-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="modal-body">
              <p className="text-xs text-[var(--text-muted)]">
                Địa điểm: {questModalLoc.name} ({questModalLoc.district})
              </p>

              <div className="form-group">
                <label className="form-label">Tiêu đề câu hỏi / thử thách</label>
                <input
                  type="text"
                  value={questTitle}
                  onChange={(e) => setQuestTitle(e.target.value)}
                  className="form-input"
                  placeholder="VD: Quét bia đá tìm năm thành lập..."
                />
              </div>

              <div className="form-group">
                <label className="form-label">Loại thử thách</label>
                <select
                  value={questType}
                  onChange={(e) =>
                    setQuestType(
                      e.target.value as
                        | 'ai_camera_ocr'
                        | 'ai_camera_scene'
                        | 'trivia_history'
                        | 'doraemon_chain'
                    )
                  }
                  className="form-select"
                >
                  <option value="ai_camera_ocr">AI Camera OCR (Quét bia đá/chữ cổ)</option>
                  <option value="ai_camera_scene">AI Camera Scene (Nhận diện cây cổ thụ/tượng)</option>
                  <option value="trivia_history">Trắc nghiệm Lịch sử - Văn hóa</option>
                  <option value="doraemon_chain">Chuỗi Doraemon Đa Manh Mối</option>
                </select>
              </div>
            </div>

            <div className="modal-footer">
              <button
                onClick={() => setQuestModalLoc(null)}
                className="btn-secondary cursor-pointer"
              >
                Hủy
              </button>
              <button onClick={handleConfirmAttachQuest} className="btn-primary cursor-pointer">
                Lưu thử thách
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Thêm Địa Điểm Công Cộng Mới */}
      {isAddPlaceOpen && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h3 className="modal-title">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>Thêm địa điểm công cộng</span>
              </h3>
              <button
                onClick={() => setIsAddPlaceOpen(false)}
                className="btn-icon-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddNewPlace}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Tên địa điểm</label>
                  <input
                    type="text"
                    required
                    value={newPlace.name}
                    onChange={(e) => setNewPlace({ ...newPlace, name: e.target.value })}
                    className="form-input"
                    placeholder="VD: Công viên Bến Bạch Đằng"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="form-label">Tỉnh / Thành phố</label>
                    <select
                      value={newPlace.provinceCode}
                      onChange={(e) => {
                        const code = e.target.value;
                        const preset =
                          PROVINCE_PRESETS.find((p) => p.code === code) || PROVINCE_PRESETS[0];
                        setNewPlace({
                          ...newPlace,
                          provinceCode: code,
                          district: preset.districts[0].name,
                          lat: preset.districts[0].lat,
                          lng: preset.districts[0].lng,
                        });
                      }}
                      className="form-select"
                    >
                      {provinceOptions.map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Khu vực / Quận / Huyện</label>
                    <input
                      type="text"
                      required
                      list="district-suggestions"
                      value={newPlace.district}
                      onChange={(e) => setNewPlace({ ...newPlace, district: e.target.value })}
                      className="form-input"
                      placeholder="VD: Quận 1"
                    />
                    <datalist id="district-suggestions">
                      {currentAddProvincePreset.districts.map((d) => (
                        <option key={d.name} value={d.name} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="form-label">Loại địa điểm</label>
                    <select
                      value={newPlace.category}
                      onChange={(e) => setNewPlace({ ...newPlace, category: e.target.value })}
                      className="form-select"
                    >
                      <option value="Công viên công cộng">Công viên công cộng</option>
                      <option value="Di tích lịch sử">Di tích lịch sử</option>
                      <option value="Di tích lịch sử & Tôn giáo">Di tích lịch sử &amp; Tôn giáo</option>
                      <option value="Danh thắng thiên nhiên">Danh thắng thiên nhiên</option>
                      <option value="Khu thể thao công cộng">Khu thể thao công cộng</option>
                      <option value="Chợ & Không gian văn hóa">Chợ &amp; Không gian văn hóa</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Địa chỉ</label>
                    <input
                      type="text"
                      value={newPlace.address}
                      onChange={(e) => setNewPlace({ ...newPlace, address: e.target.value })}
                      className="form-input"
                      placeholder="Số nhà, tên đường..."
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="form-label">Vĩ độ (Lat)</label>
                    <input
                      type="number"
                      step="0.000001"
                      required
                      value={newPlace.lat}
                      onChange={(e) => setNewPlace({ ...newPlace, lat: Number(e.target.value) })}
                      className="form-input font-mono"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Kinh độ (Lng)</label>
                    <input
                      type="number"
                      step="0.000001"
                      required
                      value={newPlace.lng}
                      onChange={(e) => setNewPlace({ ...newPlace, lng: Number(e.target.value) })}
                      className="form-input font-mono"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Mô tả ngắn</label>
                  <textarea
                    rows={2}
                    value={newPlace.description}
                    onChange={(e) => setNewPlace({ ...newPlace, description: e.target.value })}
                    className="form-textarea"
                    placeholder="Thông tin nổi bật về không gian công cộng / lịch sử..."
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setIsAddPlaceOpen(false)}
                  className="btn-secondary cursor-pointer"
                >
                  Hủy
                </button>
                <button type="submit" className="btn-primary cursor-pointer">
                  Lưu &amp; Duyệt địa điểm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Quest Drawer */}
      <AIPromptStudioDrawer
        isOpen={isAIQuestDrawerOpen}
        mode="quest"
        context={{
          regionId: selectedProvince !== 'all' ? selectedProvince : 'HCM',
          regionName:
            provinceOptions.find((p) => p.code === selectedProvince)?.name || 'TP. Hồ Chí Minh',
          locationName: aiQuestTargetLoc?.name || filteredLocations[0]?.name || '',
        }}
        onClose={() => setIsAIQuestDrawerOpen(false)}
        onApproveQuest={handleApproveAIQuest}
      />
    </div>
  );
}
