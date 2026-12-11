export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type ItemCategory = 'heritage' | 'fragment' | 'chest' | 'voucher';
export type QuestType = 'ai_camera_ocr' | 'ai_camera_scene' | 'trivia_history' | 'doraemon_chain';

export interface AIDraftItem {
  id: string;
  name: string;
  rarity: ItemRarity;
  category: ItemCategory;
  scope: 'regional' | 'universal';
  regionId: string;
  regionName: string;
  district: string;
  historicalLore: string;
  gamePerk: string;
  craftingRecipe: string;
  buffPercent: number;
  suggestedLat: number;
  suggestedLng: number;
  model3dFile: string;
  imagePrompt: string;
  imageUrl?: string;
  guardrailNotes?: string[];
}

export interface AIDraftQuest {
  id: string;
  title: string;
  questType: QuestType;
  difficulty: 'easy' | 'medium' | 'hard';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  hint: string;
  expReward: number;
  cameraTarget?: string;
  guardrailNotes?: string[];
}

const BUFF_CEILING: Record<ItemRarity, { min: number; max: number }> = {
  common: { min: 1, max: 5 },
  rare: { min: 6, max: 12 },
  epic: { min: 15, max: 25 },
  legendary: { min: 30, max: 40 },
};

const EXP_CEILING: Record<'easy' | 'medium' | 'hard', { min: number; max: number }> = {
  easy: { min: 30, max: 50 },
  medium: { min: 60, max: 100 },
  hard: { min: 120, max: 180 },
};

const FORBIDDEN_CAMERA_WORDS = ['người lạ', 'biển số xe', 'con chó', 'con mèo', 'xe máy', 'ô tô đang chạy'];

function toSlugFile(name: string): string {
  const normalized = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return `${normalized || 'artifact_item'}.glb`;
}

export function extractJsonFromText(rawText: string): unknown {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown fences if model included them
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1].trim());
    }
    const startObj = trimmed.indexOf('{');
    const endObj = trimmed.lastIndexOf('}');
    if (startObj !== -1 && endObj > startObj) {
      return JSON.parse(trimmed.slice(startObj, endObj + 1));
    }
    throw new Error('Không thể phân tích JSON hợp lệ từ phản hồi AI.');
  }
}

export function sanitizeDraftItems(
  rawItems: unknown[],
  fallbackRegion?: { regionId?: string; regionName?: string; district?: string }
): AIDraftItem[] {
  const allowedRarities: ItemRarity[] = ['common', 'rare', 'epic', 'legendary'];
  const allowedCategories: ItemCategory[] = ['heritage', 'fragment', 'chest', 'voucher'];

  return rawItems.map((entry, idx) => {
    const r = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    const notes: string[] = [];

    const rawRarity = String(r.rarity ?? 'common').toLowerCase() as ItemRarity;
    const rarity: ItemRarity = allowedRarities.includes(rawRarity) ? rawRarity : 'common';

    const rawCat = String(r.category ?? 'heritage').toLowerCase() as ItemCategory;
    const category: ItemCategory = allowedCategories.includes(rawCat) ? rawCat : 'heritage';

    const rawBuff = Number(r.buffPercent);
    const bounds = BUFF_CEILING[rarity];
    let buffPercent = Number.isFinite(rawBuff) ? Math.round(rawBuff) : bounds.min;
    if (buffPercent > bounds.max) {
      notes.push(`Đã tự động cắt trần chỉ số từ ${buffPercent}% xuống ${bounds.max}% (bậc ${rarity}).`);
      buffPercent = bounds.max;
    } else if (buffPercent < bounds.min) {
      buffPercent = bounds.min;
    }

    const name = String(r.name ?? `Cổ Vật Di Sản #${idx + 1}`).trim();
    const regionId = String(r.regionId ?? fallbackRegion?.regionId ?? 'BINH_DUONG').toUpperCase();
    const regionName = String(
      r.regionName ??
        fallbackRegion?.regionName ??
        (regionId === 'HCM'
          ? 'TP. Hồ Chí Minh'
          : regionId === 'DONG_NAI'
          ? 'Đồng Nai'
          : regionId === 'UNIVERSAL'
          ? 'Toàn Quốc'
          : 'Bình Dương')
    );

    const idPrefix = regionId === 'HCM' ? 'VP_HCM' : regionId === 'DONG_NAI' ? 'VP_DN' : regionId === 'UNIVERSAL' ? 'VP_UNI' : 'VP_BD';
    const rawId = String(r.id ?? '').trim();
    const id = rawId || `${idPrefix}_AI_${String(Date.now()).slice(-3)}${idx + 1}`;

    const lat = Number(r.suggestedLat);
    const lng = Number(r.suggestedLng);

    return {
      id,
      name,
      rarity,
      category,
      scope: r.scope === 'universal' || regionId === 'UNIVERSAL' ? 'universal' : 'regional',
      regionId,
      regionName,
      district: String(r.district ?? fallbackRegion?.district ?? 'Trung tâm'),
      historicalLore: String(
        r.historicalLore ?? 'Hiện vật văn hóa địa phương được AI đề xuất, chờ quản trị viên xác minh.'
      ),
      gamePerk: String(r.gamePerk ?? `Tăng ${buffPercent}% hiệu suất thám hiểm khu vực.`),
      craftingRecipe: String(r.craftingRecipe ?? 'Cần 5 mảnh ghép tương ứng để hoàn thiện.'),
      buffPercent,
      suggestedLat: Number.isFinite(lat) ? lat : 10.9805,
      suggestedLng: Number.isFinite(lng) ? lng : 106.6534,
      model3dFile: String(r.model3dFile || toSlugFile(name)),
      imagePrompt: String(r.imagePrompt ?? `3D isometric game icon of ${name}, clean render`),
      guardrailNotes: notes.length > 0 ? notes : undefined,
    };
  });
}

export function sanitizeDraftQuests(rawQuests: unknown[]): AIDraftQuest[] {
  const allowedTypes: QuestType[] = [
    'trivia_history',
    'ai_camera_ocr',
    'ai_camera_scene',
    'doraemon_chain',
  ];

  return rawQuests.map((entry, idx) => {
    const q = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    const notes: string[] = [];

    const rawType = String(q.questType ?? 'trivia_history') as QuestType;
    const questType: QuestType = allowedTypes.includes(rawType) ? rawType : 'trivia_history';

    const rawDiff = String(q.difficulty ?? 'medium').toLowerCase();
    const difficulty: 'easy' | 'medium' | 'hard' =
      rawDiff === 'easy' || rawDiff === 'hard' ? rawDiff : 'medium';

    const expBounds = EXP_CEILING[difficulty];
    const rawExp = Number(q.expReward);
    let expReward = Number.isFinite(rawExp) ? Math.round(rawExp) : expBounds.min;
    if (expReward > expBounds.max) {
      notes.push(`Đã tự động cắt trần EXP từ ${expReward} xuống ${expBounds.max} (${difficulty}).`);
      expReward = expBounds.max;
    } else if (expReward < expBounds.min) {
      expReward = expBounds.min;
    }

    const rawOptions = Array.isArray(q.options) ? q.options.map((o) => String(o)) : [];
    const options: [string, string, string, string] = [
      rawOptions[0] || 'Phương án A',
      rawOptions[1] || 'Phương án B',
      rawOptions[2] || 'Phương án C',
      rawOptions[3] || 'Phương án D',
    ];

    let correctIndex = Number(q.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      correctIndex = 0;
    }

    let question = String(q.question ?? 'Câu hỏi thử thách di tích thực địa').trim();
    const cameraTarget = q.cameraTarget ? String(q.cameraTarget).trim() : '';

    if (questType === 'ai_camera_ocr' || questType === 'ai_camera_scene') {
      const lowered = `${question} ${cameraTarget}`.toLowerCase();
      if (FORBIDDEN_CAMERA_WORDS.some((w) => lowered.includes(w))) {
        notes.push('Cảnh báo: Nội dung camera có dấu hiệu vật thể di động — cần Admin sửa sang vật thể cố định.');
      }
    }

    return {
      id: String(q.id ?? `Q_AI_${idx + 1}`),
      title: String(q.title ?? `Thử thách thực địa #${idx + 1}`).trim(),
      questType,
      difficulty,
      question,
      options,
      correctIndex,
      hint: String(q.hint ?? 'Quan sát bảng thông tin di tích tại chỗ.'),
      expReward,
      cameraTarget: cameraTarget || undefined,
      guardrailNotes: notes.length > 0 ? notes : undefined,
    };
  });
}
