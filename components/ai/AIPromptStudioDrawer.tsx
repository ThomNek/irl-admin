'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  Check,
  Trash2,
  Loader2,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Gift,
  HelpCircle,
  Camera,
  ShieldCheck,
} from 'lucide-react';
import { AIGenerateMode } from '../../lib/ai/designRules';
import { AIDraftItem, AIDraftQuest, ItemRarity } from '../../lib/ai/guardrails';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  provider?: string;
  items?: AIDraftItem[];
  quests?: AIDraftQuest[];
}

interface AIPromptStudioDrawerProps {
  isOpen: boolean;
  mode: AIGenerateMode;
  context?: {
    regionId?: string;
    regionName?: string;
    district?: string;
    locationName?: string;
  };
  onClose: () => void;
  onApproveItem?: (item: AIDraftItem) => void;
  onApproveQuest?: (quest: AIDraftQuest) => void;
}

export const AIPromptStudioDrawer: React.FC<AIPromptStudioDrawerProps> = ({
  isOpen,
  mode,
  context,
  onClose,
  onApproveItem,
  onApproveQuest,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [promptInput, setPromptInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [approvedIds, setApprovedIds] = useState<Record<string, boolean>>({});
  const [dismissedIds, setDismissedIds] = useState<Record<string, boolean>>({});
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  if (!isOpen) return null;

  const quickPrompts =
    mode === 'item'
      ? [
          `Tạo 3 cổ vật di sản đặc trưng cho ${context?.regionName || 'Bình Dương'} (1 Thường, 1 Hiếm, 1 Sử Thi)`,
          'Tạo 3 mảnh ghép chung (Universal) rơi ở mọi địa điểm để xây dựng Nông trại',
          'Tạo 1 bảo vật Huyền Thoại gắn với di tích lịch sử cấp quốc gia kèm đặc quyền Radar',
        ]
      : [
          `Tạo 3 câu hỏi trắc nghiệm lịch sử chuẩn xác cho ${context?.locationName || context?.regionName || 'địa điểm này'}`,
          `Tạo 2 thử thách AI Camera OCR / Scene quét vật thể cố định tại ${context?.locationName || 'di tích công cộng'}`,
          `Tạo chuỗi 3 câu đố từ dễ đến khó về văn hóa ${context?.regionName || 'địa phương'}`,
        ];

  const handleSendPrompt = async (customText?: string) => {
    const textToSend = (customText ?? promptInput).trim();
    if (!textToSend || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: textToSend,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setPromptInput('');
    setIsLoading(true);

    try {
      const history = nextMessages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(0, -1)
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          text: m.text,
        }));

      const res = await fetch('/api/admin/ai-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          prompt: textToSend,
          context,
          history,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: 'error',
            text: data.error || 'Không thể sinh dữ liệu từ AI. Vui lòng thử lại.',
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.assistantNote || 'Đã tạo bản nháp thành công.',
          provider: data.provider,
          items: data.items,
          quests: data.quests,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'error',
          text: `Lỗi kết nối server: ${err instanceof Error ? err.message : String(err)}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateDraftItem = (
    msgId: string,
    itemId: string,
    patch: Partial<AIDraftItem>
  ) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.items) return m;
        return {
          ...m,
          items: m.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
        };
      })
    );
  };

  const handleUpdateDraftQuest = (
    msgId: string,
    questId: string,
    patch: Partial<AIDraftQuest>
  ) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.quests) return m;
        return {
          ...m,
          quests: m.quests.map((q) => (q.id === questId ? { ...q, ...patch } : q)),
        };
      })
    );
  };

  const handleReset = () => {
    setMessages([]);
    setApprovedIds({});
    setDismissedIds({});
  };

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        className="drawer-panel"
        style={{ maxWidth: '540px' }}
        role="dialog"
        aria-label="Khung Chat AI thiết kế"
      >
        {/* Header */}
        <div className="drawer-header">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
              <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)] truncate">
                {mode === 'item'
                  ? 'Trợ lý AI Thiết kế Vật phẩm'
                  : 'Trợ lý AI Tạo Câu hỏi & Thử thách'}
              </h3>
            </div>
            <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">
                Kẹp sẵn Quy tắc cân bằng Game ·{' '}
                {context?.locationName || context?.regionName || 'Toàn hệ thống'}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="btn-icon-subtle"
                title="Làm mới khung chat"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="btn-icon-subtle"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Chat Stream Body */}
        <div className="drawer-body" style={{ gap: '12px' }}>
          {messages.length === 0 && (
            <div className="p-3.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-page)] space-y-3">
              <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Nhập mô tả ngắn bên dưới — AI sẽ tự động áp dụng{' '}
                <strong className="text-[var(--text-primary)]">File Quy tắc Thiết kế</strong>{' '}
                (chuẩn sử liệu, giới hạn trần chỉ số/EXP, JSON sạch) và trả về các{' '}
                <strong className="text-[var(--text-primary)]">thẻ bản nháp</strong> để Admin sửa nhanh và bấm{' '}
                <strong className="text-blue-600">Duyệt &amp; Lưu</strong>.
              </div>

              <div className="space-y-1.5">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-light)]">
                  Gợi ý Prompt nhanh
                </div>
                {quickPrompts.map((qp, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSendPrompt(qp)}
                    className="w-full text-left px-3 py-2 rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-blue-600 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    &ldquo;{qp}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div
                    className="max-w-[85%] px-3.5 py-2 rounded-lg text-xs text-white leading-relaxed"
                    style={{ backgroundColor: 'var(--brand-blue)' }}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            }

            if (msg.role === 'error') {
              return (
                <div
                  key={msg.id}
                  className="p-3 rounded-lg border text-xs flex items-start gap-2"
                  style={{
                    backgroundColor: 'var(--status-danger-bg)',
                    borderColor: 'var(--status-danger-border)',
                    color: 'var(--status-danger)',
                  }}
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="leading-relaxed break-words">{msg.text}</div>
                </div>
              );
            }

            const visibleItems = (msg.items || []).filter((it) => !dismissedIds[`${msg.id}_${it.id}`]);
            const visibleQuests = (msg.quests || []).filter((q) => !dismissedIds[`${msg.id}_${q.id}`]);

            return (
              <div key={msg.id} className="space-y-2.5">
                {/* Assistant Note */}
                <div className="p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-page)] text-xs text-[var(--text-secondary)] leading-relaxed">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                      Đề xuất từ AI
                    </span>
                    {msg.provider && (
                      <span className="text-[10px] text-[var(--text-light)] font-mono">
                        {msg.provider}
                      </span>
                    )}
                  </div>
                  <p>{msg.text}</p>
                </div>

                {/* Draft Items Preview Cards */}
                {visibleItems.length > 0 && (
                  <div className="space-y-2">
                    {visibleItems.length > 1 && onApproveItem && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            visibleItems.forEach((it) => {
                              const k = `${msg.id}_${it.id}`;
                              if (!approvedIds[k]) {
                                onApproveItem(it);
                                setApprovedIds((p) => ({ ...p, [k]: true }));
                              }
                            });
                          }}
                          className="triage-mini-btn success"
                        >
                          <Check className="w-3 h-3" />
                          <span>Duyệt tất cả ({visibleItems.length})</span>
                        </button>
                      </div>
                    )}

                    {visibleItems.map((it) => {
                      const key = `${msg.id}_${it.id}`;
                      const isApproved = !!approvedIds[key];

                      return (
                        <div
                          key={key}
                          className="p-3 rounded-lg border bg-[var(--bg-card)] space-y-2 text-xs"
                          style={{
                            borderColor: isApproved
                              ? 'var(--status-success-border)'
                              : 'var(--border-color)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <Gift className="w-3.5 h-3.5 text-blue-600" />
                              <span className="item-id-badge">{it.id}</span>
                              <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-[var(--bg-page)] border border-[var(--border-color)] text-[var(--text-muted)]">
                                {it.scope === 'universal' ? 'Mảnh Chung' : it.regionName}
                              </span>
                            </div>

                            <select
                              value={it.rarity}
                              disabled={isApproved}
                              onChange={(e) =>
                                handleUpdateDraftItem(msg.id, it.id, {
                                  rarity: e.target.value as ItemRarity,
                                })
                              }
                              className="px-2 py-0.5 rounded border border-[var(--border-color)] bg-[var(--bg-page)] text-[11px] font-semibold text-[var(--text-primary)]"
                            >
                              <option value="common">Thường</option>
                              <option value="rare">Hiếm</option>
                              <option value="epic">Sử Thi</option>
                              <option value="legendary">Huyền Thoại</option>
                            </select>
                          </div>

                          <input
                            type="text"
                            disabled={isApproved}
                            value={it.name}
                            onChange={(e) =>
                              handleUpdateDraftItem(msg.id, it.id, { name: e.target.value })
                            }
                            className="form-input font-semibold"
                            style={{ padding: '5px 8px' }}
                          />

                          <textarea
                            rows={2}
                            disabled={isApproved}
                            value={it.historicalLore}
                            onChange={(e) =>
                              handleUpdateDraftItem(msg.id, it.id, {
                                historicalLore: e.target.value,
                              })
                            }
                            className="form-textarea"
                            style={{ padding: '5px 8px', fontSize: '11.5px' }}
                          />

                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              disabled={isApproved}
                              value={it.gamePerk}
                              onChange={(e) =>
                                handleUpdateDraftItem(msg.id, it.id, { gamePerk: e.target.value })
                              }
                              className="form-input"
                              style={{ padding: '5px 8px', fontSize: '11.5px' }}
                              placeholder="Đặc quyền trong game"
                            />
                            <input
                              type="text"
                              disabled={isApproved}
                              value={it.district}
                              onChange={(e) =>
                                handleUpdateDraftItem(msg.id, it.id, { district: e.target.value })
                              }
                              className="form-input"
                              style={{ padding: '5px 8px', fontSize: '11.5px' }}
                              placeholder="Quận / Huyện"
                            />
                          </div>

                          <div className="text-[11px] text-[var(--text-muted)] flex items-center justify-between gap-2">
                            <span className="truncate">Ghép: {it.craftingRecipe}</span>
                            <span className="font-mono shrink-0">🧊 {it.model3dFile}</span>
                          </div>

                          {it.guardrailNotes && it.guardrailNotes.length > 0 && (
                            <div
                              className="px-2.5 py-1.5 rounded text-[11px]"
                              style={{
                                backgroundColor: 'var(--status-warning-bg)',
                                color: 'var(--status-warning)',
                                border: '1px solid var(--status-warning-border)',
                              }}
                            >
                              {it.guardrailNotes.join(' ')}
                            </div>
                          )}

                          <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-[var(--border-subtle)]">
                            {isApproved ? (
                              <span className="status-badge-approved">
                                <CheckCircle2 className="w-3 h-3" /> Đã duyệt &amp; Lưu
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDismissedIds((p) => ({ ...p, [key]: true }))
                                  }
                                  className="triage-mini-btn"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Bỏ qua</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onApproveItem?.(it);
                                    setApprovedIds((p) => ({ ...p, [key]: true }));
                                  }}
                                  className="triage-mini-btn success"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Duyệt &amp; Lưu</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Draft Quests Preview Cards */}
                {visibleQuests.length > 0 && (
                  <div className="space-y-2">
                    {visibleQuests.map((q) => {
                      const key = `${msg.id}_${q.id}`;
                      const isApproved = !!approvedIds[key];
                      const isCamera =
                        q.questType === 'ai_camera_ocr' || q.questType === 'ai_camera_scene';

                      return (
                        <div
                          key={key}
                          className="p-3 rounded-lg border bg-[var(--bg-card)] space-y-2 text-xs"
                          style={{
                            borderColor: isApproved
                              ? 'var(--status-success-border)'
                              : 'var(--border-color)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-blue-600 text-[11px]">
                              {isCamera ? (
                                <Camera className="w-3.5 h-3.5" />
                              ) : (
                                <HelpCircle className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {q.questType === 'ai_camera_ocr'
                                  ? 'AI Camera OCR'
                                  : q.questType === 'ai_camera_scene'
                                  ? 'AI Camera Scene'
                                  : q.questType === 'doraemon_chain'
                                  ? 'Chuỗi manh mối'
                                  : 'Trắc nghiệm lịch sử'}
                              </span>
                            </span>

                            <div className="flex items-center gap-1.5 tabular-nums">
                              <span className="item-id-badge uppercase">{q.difficulty}</span>
                              <span className="status-badge-approved">+{q.expReward} EXP</span>
                            </div>
                          </div>

                          <input
                            type="text"
                            disabled={isApproved}
                            value={q.title}
                            onChange={(e) =>
                              handleUpdateDraftQuest(msg.id, q.id, { title: e.target.value })
                            }
                            className="form-input font-semibold"
                            style={{ padding: '5px 8px' }}
                          />

                          <textarea
                            rows={2}
                            disabled={isApproved}
                            value={q.question}
                            onChange={(e) =>
                              handleUpdateDraftQuest(msg.id, q.id, { question: e.target.value })
                            }
                            className="form-textarea"
                            style={{ padding: '5px 8px', fontSize: '11.5px' }}
                          />

                          {!isCamera && (
                            <div className="grid grid-cols-1 gap-1">
                              {q.options.map((opt, oi) => {
                                const isCorrect = q.correctIndex === oi;
                                const letter = ['A', 'B', 'C', 'D'][oi];
                                return (
                                  <button
                                    key={oi}
                                    type="button"
                                    disabled={isApproved}
                                    onClick={() =>
                                      handleUpdateDraftQuest(msg.id, q.id, { correctIndex: oi })
                                    }
                                    className="text-left px-2.5 py-1.5 rounded border text-[11.5px] flex items-center justify-between gap-2 transition-colors"
                                    style={{
                                      borderColor: isCorrect
                                        ? 'var(--status-success-border)'
                                        : 'var(--border-color)',
                                      backgroundColor: isCorrect
                                        ? 'var(--status-success-bg)'
                                        : 'var(--bg-page)',
                                      color: isCorrect
                                        ? 'var(--status-success)'
                                        : 'var(--text-secondary)',
                                      fontWeight: isCorrect ? 600 : 400,
                                    }}
                                    title="Bấm để chọn làm đáp án đúng"
                                  >
                                    <span>
                                      {letter}. {opt}
                                    </span>
                                    {isCorrect && <Check className="w-3.5 h-3.5 shrink-0" />}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {q.cameraTarget && (
                            <div className="text-[11px] text-[var(--text-secondary)] bg-[var(--bg-page)] px-2.5 py-1.5 rounded border border-[var(--border-color)]">
                              Mục tiêu quét cố định: <strong>{q.cameraTarget}</strong>
                            </div>
                          )}

                          <div className="text-[11px] text-[var(--text-muted)]">
                            Gợi ý: {q.hint}
                          </div>

                          {q.guardrailNotes && q.guardrailNotes.length > 0 && (
                            <div
                              className="px-2.5 py-1.5 rounded text-[11px]"
                              style={{
                                backgroundColor: 'var(--status-warning-bg)',
                                color: 'var(--status-warning)',
                                border: '1px solid var(--status-warning-border)',
                              }}
                            >
                              {q.guardrailNotes.join(' ')}
                            </div>
                          )}

                          <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-[var(--border-subtle)]">
                            {isApproved ? (
                              <span className="status-badge-approved">
                                <CheckCircle2 className="w-3 h-3" /> Đã duyệt &amp; Gắn
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDismissedIds((p) => ({ ...p, [key]: true }))
                                  }
                                  className="triage-mini-btn"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Bỏ qua</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onApproveQuest?.(q);
                                    setApprovedIds((p) => ({ ...p, [key]: true }));
                                  }}
                                  className="triage-mini-btn success"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Duyệt &amp; Gắn câu đố</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {isLoading && (
            <div className="p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-page)] flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span>AI đang đối chiếu File Quy tắc Thiết kế và sinh bản nháp JSON...</span>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Prompt Chat Input Footer */}
        <div
          className="drawer-footer"
          style={{ flexDirection: 'column', alignItems: 'stretch', gap: '8px' }}
        >
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendPrompt();
                }
              }}
              placeholder={
                mode === 'item'
                  ? 'Nhập prompt tạo vật phẩm (VD: Tạo 2 cổ vật gốm Lái Thiêu bậc Hiếm)...'
                  : 'Nhập prompt tạo câu hỏi (VD: Tạo 3 câu trắc nghiệm lịch sử Chùa Bà)...'
              }
              className="form-textarea flex-1 resize-none"
            />
            <button
              type="button"
              disabled={isLoading || !promptInput.trim()}
              onClick={() => handleSendPrompt()}
              className="btn-primary h-[54px] px-4 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
          <div className="text-[10.5px] text-[var(--text-light)] flex items-center justify-between">
            <span>Nhấn Enter để gửi · Shift + Enter để xuống dòng</span>
            <span>Bản nháp chỉ lưu khi Admin bấm Duyệt</span>
          </div>
        </div>
      </aside>
    </>
  );
};
