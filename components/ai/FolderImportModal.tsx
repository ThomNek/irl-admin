'use client';

import React, { useRef, useState } from 'react';
import {
  FolderOpen,
  FileUp,
  X,
  Check,
  Loader2,
  Box,
  FileSpreadsheet,
  AlertCircle,
} from 'lucide-react';
import { ItemRarity } from '../../lib/ai/guardrails';

export interface ImportedFolderItem {
  id: string;
  name: string;
  regionId: string;
  regionName: string;
  district: string;
  rarity: ItemRarity;
  category: 'heritage' | 'fragment' | 'chest' | 'voucher';
  historicalLore: string;
  suggestedLat: number;
  suggestedLng: number;
  gamePerk: string;
  model3dFile: string;
  imageUrl?: string;
  isActive: boolean;
}

interface PendingEntry {
  key: string;
  selected: boolean;
  id: string;
  name: string;
  rarity: ItemRarity;
  regionId: string;
  district: string;
  historicalLore: string;
  gamePerk: string;
  model3dFile: string;
  imageFile?: File;
  modelFile?: File;
  previewUrl?: string;
  sourceKind: 'asset' | 'csv' | 'json';
}

interface FolderImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportItems: (items: ImportedFolderItem[]) => void;
}

function prettifyNameFromFile(fileName: string): string {
  const base = fileName.replace(/\.[^/.]+$/, '');
  return base
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getBaseKey(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '').toLowerCase();
}

function parseCsvText(csvText: string): PendingEntry[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, '').toLowerCase());
  const rows: PendingEntry[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const getCol = (...aliases: string[]) => {
      for (const a of aliases) {
        const idx = headers.indexOf(a);
        if (idx !== -1 && cols[idx]) return cols[idx];
      }
      return '';
    };

    const name = getCol('name', 'ten', 'ten_vat_pham', 'item_name');
    if (!name) continue;
    const rawRarity = getCol('rarity', 'do_hiem').toLowerCase() as ItemRarity;
    const rarity: ItemRarity = ['common', 'rare', 'epic', 'legendary'].includes(rawRarity)
      ? rawRarity
      : 'common';

    rows.push({
      key: `csv_${i}_${Date.now()}`,
      selected: true,
      id: getCol('id', 'item_id', 'ma') || `VP_CSV_${i}`,
      name,
      rarity,
      regionId: getCol('region_id', 'regionid', 'region') || 'BINH_DUONG',
      district: getCol('district', 'quan_huyen') || 'TP. Thủ Dầu Một',
      historicalLore:
        getCol('historical_lore', 'lore', 'mo_ta') ||
        'Dữ liệu vật phẩm được nhập từ tệp CSV thiết kế.',
      gamePerk: getCol('game_perk', 'perk', 'dac_quyen') || 'Tăng 5% hiệu suất thám hiểm.',
      model3dFile: getCol('model_3d_file', 'model3dfile', 'model') || `${getBaseKey(name)}.glb`,
      sourceKind: 'csv',
    });
  }

  return rows;
}

export const FolderImportModal: React.FC<FolderImportModalProps> = ({
  isOpen,
  onClose,
  onImportItems,
}) => {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<PendingEntry[]>([]);
  const [defaultRegion, setDefaultRegion] = useState('BINH_DUONG');
  const [defaultDistrict, setDefaultDistrict] = useState('TP. Thủ Dầu Một');
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const processSelectedFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);

    const files = Array.from(fileList);
    const assetMap = new Map<string, PendingEntry>();
    const structuredEntries: PendingEntry[] = [];

    for (const file of files) {
      const lower = file.name.toLowerCase();

      if (lower.endsWith('.csv')) {
        const text = await file.text();
        structuredEntries.push(...parseCsvText(text));
        continue;
      }

      if (lower.endsWith('.json')) {
        try {
          const parsed = JSON.parse(await file.text());
          const arr = Array.isArray(parsed)
            ? parsed
            : Array.isArray(parsed.items)
            ? parsed.items
            : [];
          arr.forEach((raw: Record<string, unknown>, idx: number) => {
            const name = String(raw.name || `Item JSON #${idx + 1}`);
            const rawR = String(raw.rarity || 'common').toLowerCase() as ItemRarity;
            structuredEntries.push({
              key: `json_${idx}_${Date.now()}`,
              selected: true,
              id: String(raw.id || raw.item_id || `VP_JSON_${idx + 1}`),
              name,
              rarity: ['common', 'rare', 'epic', 'legendary'].includes(rawR) ? rawR : 'common',
              regionId: String(raw.regionId || raw.region_id || defaultRegion),
              district: String(raw.district || defaultDistrict),
              historicalLore: String(
                raw.historicalLore || raw.historical_lore || 'Nhập từ file JSON cấu hình vật phẩm.'
              ),
              gamePerk: String(raw.gamePerk || raw.game_perk || 'Tăng 5% hiệu suất thám hiểm.'),
              model3dFile: String(raw.model3dFile || raw.model_3d_file || `${getBaseKey(name)}.glb`),
              sourceKind: 'json',
            });
          });
        } catch {
          setErrorMsg(`File ${file.name} không đúng định dạng JSON hợp lệ.`);
        }
        continue;
      }

      const isImage = /\.(png|jpe?g|webp|svg|gif)$/i.test(lower);
      const isModel = /\.(glb|gltf)$/i.test(lower);
      if (!isImage && !isModel) continue;

      const baseKey = getBaseKey(file.name);
      const existing = assetMap.get(baseKey);
      if (existing) {
        if (isImage) {
          existing.imageFile = file;
          existing.previewUrl = URL.createObjectURL(file);
        }
        if (isModel) {
          existing.modelFile = file;
          existing.model3dFile = file.name;
        }
      } else {
        const prettyName = prettifyNameFromFile(file.name);
        assetMap.set(baseKey, {
          key: `asset_${baseKey}_${Date.now()}`,
          selected: true,
          id: `VP_LOCAL_${String(assetMap.size + 1).padStart(2, '0')}`,
          name: prettyName,
          rarity: 'common',
          regionId: defaultRegion,
          district: defaultDistrict,
          historicalLore: `Vật phẩm được Admin tải lên từ thư mục cục bộ (${file.name}).`,
          gamePerk: 'Trưng bày bộ sưu tập & cộng điểm thám hiểm.',
          model3dFile: isModel ? file.name : `${baseKey}.glb`,
          imageFile: isImage ? file : undefined,
          modelFile: isModel ? file : undefined,
          previewUrl: isImage ? URL.createObjectURL(file) : undefined,
          sourceKind: 'asset',
        });
      }
    }

    const combined = [...Array.from(assetMap.values()), ...structuredEntries];
    if (combined.length === 0) {
      setErrorMsg(
        'Không tìm thấy tệp hỗ trợ trong thư mục đã chọn (.png, .jpg, .webp, .glb, .csv, .json).'
      );
      return;
    }

    setEntries((prev) => [...prev, ...combined]);
  };

  const handleConfirmImport = async () => {
    const selected = entries.filter((e) => e.selected);
    if (selected.length === 0) return;

    setIsUploading(true);
    setErrorMsg(null);

    try {
      const filesToUpload: File[] = [];
      const fileKeyMap = new Map<File, { entryKey: string; kind: 'image' | 'model3d' }>();

      for (const entry of selected) {
        if (entry.imageFile) {
          filesToUpload.push(entry.imageFile);
          fileKeyMap.set(entry.imageFile, { entryKey: entry.key, kind: 'image' });
        }
        if (entry.modelFile) {
          filesToUpload.push(entry.modelFile);
          fileKeyMap.set(entry.modelFile, { entryKey: entry.key, kind: 'model3d' });
        }
      }

      const uploadedUrlByEntry: Record<string, { imageUrl?: string; modelSavedName?: string }> = {};

      if (filesToUpload.length > 0) {
        const formData = new FormData();
        filesToUpload.forEach((f) => formData.append('files', f));

        const res = await fetch('/api/admin/upload-item', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Tải tệp lên server thất bại.');
        }

        const uploadedList: { originalName: string; savedName: string; url: string; kind: 'image' | 'model3d' }[] =
          data.uploaded || [];

        for (const entry of selected) {
          const matchedImg = entry.imageFile
            ? uploadedList.find((u) => u.kind === 'image' && u.originalName === entry.imageFile?.name)
            : undefined;
          const matchedModel = entry.modelFile
            ? uploadedList.find((u) => u.kind === 'model3d' && u.originalName === entry.modelFile?.name)
            : undefined;

          uploadedUrlByEntry[entry.key] = {
            imageUrl: matchedImg?.url || entry.previewUrl,
            modelSavedName: matchedModel?.savedName || entry.model3dFile,
          };
        }
      }

      const finalItems: ImportedFolderItem[] = selected.map((e) => {
        const regName =
          e.regionId === 'HCM'
            ? 'TP. Hồ Chí Minh'
            : e.regionId === 'DONG_NAI'
            ? 'Đồng Nai'
            : e.regionId === 'UNIVERSAL'
            ? 'Toàn Quốc'
            : 'Bình Dương';

        return {
          id: e.id,
          name: e.name,
          regionId: e.regionId,
          regionName: regName,
          district: e.district,
          rarity: e.rarity,
          category: 'heritage',
          historicalLore: e.historicalLore,
          suggestedLat: 10.9805,
          suggestedLng: 106.6534,
          gamePerk: e.gamePerk,
          model3dFile: uploadedUrlByEntry[e.key]?.modelSavedName || e.model3dFile,
          imageUrl: uploadedUrlByEntry[e.key]?.imageUrl || e.previewUrl,
          isActive: true,
        };
      });

      onImportItems(finalItems);
      setEntries([]);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi không xác định khi tải tệp.');
    } finally {
      setIsUploading(false);
    }
  };

  const selectedCount = entries.filter((e) => e.selected).length;

  return (
    <div className="modal-overlay">
      <div className="modal-dialog" style={{ maxWidth: '680px' }}>
        <div className="modal-header">
          <h2 className="modal-title">
            <FolderOpen className="w-4 h-4 text-blue-600" />
            <span>Tải Vật phẩm từ Thư mục / CSV / JSON</span>
          </h2>
          <button type="button" onClick={onClose} className="btn-icon-subtle">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="modal-body">
          {/* Default Region / District for imported items */}
          <div className="grid grid-cols-2 gap-3">
            <div className="form-group">
              <label className="form-label">Khu vực mặc định khi nhập</label>
              <select
                value={defaultRegion}
                onChange={(e) => setDefaultRegion(e.target.value)}
                className="form-select"
              >
                <option value="BINH_DUONG">Tỉnh Bình Dương</option>
                <option value="HCM">TP. Hồ Chí Minh</option>
                <option value="DONG_NAI">Tỉnh Đồng Nai</option>
                <option value="UNIVERSAL">Toàn Quốc (Mảnh Chung)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Quận / Huyện / Xã mặc định</label>
              <input
                type="text"
                value={defaultDistrict}
                onChange={(e) => setDefaultDistrict(e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          {/* 2 Upload Triggers: Pick Folder or Pick Files (Images / GLB / CSV / JSON) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="p-4 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-page)] hover:border-blue-600 transition-colors text-left flex items-start gap-3"
            >
              <FolderOpen className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  Chọn cả Thư mục trên máy
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Tự động đọc toàn bộ ảnh (.png, .jpg, .webp) &amp; model 3D (.glb) trong thư mục
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => filesInputRef.current?.click()}
              className="p-4 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-page)] hover:border-blue-600 transition-colors text-left flex items-start gap-3"
            >
              <FileUp className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  Chọn nhiều tệp lẻ / CSV / JSON
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Hỗ trợ ảnh lẻ, file .glb hoặc danh sách vật phẩm xuất từ Excel (.csv, .json)
                </div>
              </div>
            </button>

            {/* Hidden folder input */}
            <input
              ref={folderInputRef}
              type="file"
              multiple
              // eslint-disable-next-line @typescript-eslint/ban-ts-comment
              // @ts-ignore - webkitdirectory is supported in Chromium/Edge/Safari
              webkitdirectory=""
              directory=""
              className="hidden"
              onChange={(e) => {
                processSelectedFiles(e.target.files);
                e.target.value = '';
              }}
            />

            {/* Hidden multi-file input */}
            <input
              ref={filesInputRef}
              type="file"
              multiple
              accept=".png,.jpg,.jpeg,.webp,.svg,.glb,.gltf,.csv,.json"
              className="hidden"
              onChange={(e) => {
                processSelectedFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          {errorMsg && (
            <div
              className="p-2.5 rounded-lg border text-xs flex items-center gap-2"
              style={{
                backgroundColor: 'var(--status-danger-bg)',
                borderColor: 'var(--status-danger-border)',
                color: 'var(--status-danger)',
              }}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Preview List */}
          {entries.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  Danh sách phát hiện ({selectedCount}/{entries.length} mục được chọn)
                </span>
                <button
                  type="button"
                  onClick={() => setEntries([])}
                  className="text-[11px] text-[var(--text-muted)] hover:text-red-600"
                >
                  Xóa danh sách tạm
                </button>
              </div>

              <div className="border border-[var(--border-color)] rounded-lg divide-y divide-[var(--border-subtle)] max-h-[260px] overflow-y-auto">
                {entries.map((item) => (
                  <div
                    key={item.key}
                    className="p-2.5 bg-[var(--bg-card)] flex items-center gap-2.5 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={(e) =>
                        setEntries((prev) =>
                          prev.map((x) =>
                            x.key === item.key ? { ...x, selected: e.target.checked } : x
                          )
                        )
                      }
                    />

                    {/* Thumbnail */}
                    <div className="w-10 h-10 rounded border border-[var(--border-color)] bg-[var(--bg-page)] flex items-center justify-center overflow-hidden shrink-0">
                      {item.previewUrl ? (
                        <img
                          src={item.previewUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : item.sourceKind === 'csv' || item.sourceKind === 'json' ? (
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Box className="w-4 h-4 text-blue-600" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          setEntries((prev) =>
                            prev.map((x) =>
                              x.key === item.key ? { ...x, name: e.target.value } : x
                            )
                          )
                        }
                        className="form-input"
                        style={{ padding: '4px 7px', fontSize: '12px' }}
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={item.id}
                          onChange={(e) =>
                            setEntries((prev) =>
                              prev.map((x) =>
                                x.key === item.key ? { ...x, id: e.target.value } : x
                              )
                            )
                          }
                          className="form-input font-mono w-28"
                          style={{ padding: '4px 7px', fontSize: '11px' }}
                        />
                        <select
                          value={item.rarity}
                          onChange={(e) =>
                            setEntries((prev) =>
                              prev.map((x) =>
                                x.key === item.key
                                  ? { ...x, rarity: e.target.value as ItemRarity }
                                  : x
                              )
                            )
                          }
                          className="form-select flex-1"
                          style={{ padding: '4px 6px', fontSize: '11px' }}
                        >
                          <option value="common">Thường</option>
                          <option value="rare">Hiếm</option>
                          <option value="epic">Sử Thi</option>
                          <option value="legendary">Huyền Thoại</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" onClick={onClose} className="btn-secondary">
            Đóng
          </button>
          <button
            type="button"
            disabled={isUploading || selectedCount === 0}
            onClick={handleConfirmImport}
            className="btn-primary disabled:opacity-50"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang tải tệp lên...</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Tải lên &amp; Nhập ({selectedCount}) vật phẩm</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
