import { NextRequest, NextResponse } from 'next/server';
import {
  AIGenerateMode,
  ITEM_DESIGN_RULES_PROMPT,
  QUEST_DESIGN_RULES_PROMPT,
} from '../../../../lib/ai/designRules';
import {
  extractJsonFromText,
  sanitizeDraftItems,
  sanitizeDraftQuests,
} from '../../../../lib/ai/guardrails';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface GenerateRequestBody {
  mode: AIGenerateMode;
  prompt: string;
  context?: {
    regionId?: string;
    regionName?: string;
    district?: string;
    locationName?: string;
  };
  history?: ChatTurn[];
}

function buildEndpoints(apiKey: string): { label: string; url: string }[] {
  const encodedKey = encodeURIComponent(apiKey);
  const isVertexExpressKey = apiKey.startsWith('AQ.');

  if (isVertexExpressKey) {
    return [
      {
        label: 'Vertex AI Express (gemini-2.5-flash)',
        url: `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent?key=${encodedKey}`,
      },
      {
        label: 'Vertex AI Express (gemini-2.0-flash)',
        url: `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.0-flash:generateContent?key=${encodedKey}`,
      },
      {
        label: 'Google AI Studio (gemini-2.5-flash)',
        url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodedKey}`,
      },
    ];
  }

  return [
    {
      label: 'Google AI Studio (gemini-2.5-flash)',
      url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodedKey}`,
    },
    {
      label: 'Google AI Studio (gemini-2.0-flash)',
      url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodedKey}`,
    },
  ];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateRequestBody;
    const mode: AIGenerateMode = body.mode === 'quest' ? 'quest' : 'item';
    const userPrompt = String(body.prompt ?? '').trim();

    if (!userPrompt) {
      return NextResponse.json(
        { error: 'Vui lòng nhập yêu cầu (prompt) trước khi gửi.' },
        { status: 400 }
      );
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Thiếu cấu hình GEMINI_API_KEY trong file .env.local trên server.' },
        { status: 500 }
      );
    }

    const systemPrompt =
      mode === 'item' ? ITEM_DESIGN_RULES_PROMPT : QUEST_DESIGN_RULES_PROMPT;

    const contextLines: string[] = [];
    if (body.context?.regionName) contextLines.push(`Tỉnh/Thành đang chọn: ${body.context.regionName}`);
    if (body.context?.district) contextLines.push(`Quận/Huyện/Xã: ${body.context.district}`);
    if (body.context?.locationName) contextLines.push(`Địa điểm công cộng mục tiêu: ${body.context.locationName}`);

    const contextualPrompt =
      contextLines.length > 0
        ? `[BỐI CẢNH HIỆN TẠI]\n${contextLines.join('\n')}\n\n[YÊU CẦU CỦA ADMIN]\n${userPrompt}`
        : `[YÊU CẦU CỦA ADMIN]\n${userPrompt}`;

    const recentHistory = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const contents = [
      ...recentHistory.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.text }],
      })),
      {
        role: 'user',
        parts: [{ text: contextualPrompt }],
      },
    ];

    const payload = {
      systemInstruction: {
        role: 'system',
        parts: [{ text: systemPrompt }],
      },
      contents,
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    };

    const endpoints = buildEndpoints(apiKey);
    let lastErrorText = 'Không thể kết nối tới dịch vụ Gemini.';
    let rawModelText: string | null = null;
    let usedProvider = '';

    for (const ep of endpoints) {
      try {
        const res = await fetch(ep.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errText = await res.text();
          lastErrorText = `${ep.label} trả về HTTP ${res.status}: ${errText.slice(0, 260)}`;
          continue;
        }

        const data = await res.json();
        const text =
          data?.candidates?.[0]?.content?.parts
            ?.map((p: { text?: string }) => p.text || '')
            .join('\n') || '';

        if (text.trim()) {
          rawModelText = text;
          usedProvider = ep.label;
          break;
        } else {
          lastErrorText = `${ep.label} trả về phản hồi rỗng.`;
        }
      } catch (err) {
        lastErrorText = `${ep.label} lỗi kết nối: ${err instanceof Error ? err.message : String(err)}`;
      }
    }

    if (!rawModelText) {
      return NextResponse.json(
        { error: lastErrorText },
        { status: 502 }
      );
    }

    const parsed = extractJsonFromText(rawModelText) as Record<string, unknown>;
    const assistantNote = String(
      parsed.assistantNote ||
        (mode === 'item'
          ? 'Đã tạo xong các bản nháp vật phẩm theo quy tắc thiết kế. Mời Admin kiểm duyệt trước khi lưu.'
          : 'Đã tạo xong bộ câu hỏi thử thách. Mời Admin kiểm duyệt trước khi gắn vào địa điểm.')
    );

    if (mode === 'item') {
      const rawItems = Array.isArray(parsed.items)
        ? parsed.items
        : Array.isArray(parsed)
        ? parsed
        : [];
      const items = sanitizeDraftItems(rawItems, body.context);
      return NextResponse.json({
        mode: 'item',
        provider: usedProvider,
        assistantNote,
        items,
      });
    } else {
      const rawQuests = Array.isArray(parsed.quests)
        ? parsed.quests
        : Array.isArray(parsed)
        ? parsed
        : [];
      const quests = sanitizeDraftQuests(rawQuests);
      return NextResponse.json({
        mode: 'quest',
        provider: usedProvider,
        assistantNote,
        quests,
      });
    }
  } catch (err) {
    return NextResponse.json(
      {
        error: `Lỗi xử lý AI: ${err instanceof Error ? err.message : String(err)}`,
      },
      { status: 500 }
    );
  }
}
