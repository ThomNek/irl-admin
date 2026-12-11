'use client';

import React from 'react';
import {
  X,
  MapPin,
  ShieldAlert,
  CheckCircle2,
  QrCode,
  Radar,
  Users,
  Lock,
  Clock,
  Navigation,
} from 'lucide-react';
import { OpsEventRecord } from './opsTypes';

interface OpsSlideOverDrawerProps {
  event: OpsEventRecord | null;
  onClose: () => void;
  onFocusMap: (event: OpsEventRecord) => void;
  onResolve: (id: string) => void;
  onToggleLock: (id: string) => void;
}

export const OpsSlideOverDrawer: React.FC<OpsSlideOverDrawerProps> = ({
  event,
  onClose,
  onFocusMap,
  onResolve,
  onToggleLock,
}) => {
  if (!event) return null;

  const isGeofenceOk = event.haversineMeters <= event.geofenceRadiusMeters;
  const isQrOk = event.qrStatus === 'valid';
  const isWarning = event.status === 'warning';
  const isLocked = event.status === 'locked';

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="drawer-panel" role="dialog" aria-label="Chi tiết sự kiện thực địa">
        {/* Header */}
        <div className="drawer-header">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="item-id-badge">{event.id}</span>
              {isLocked ? (
                <span className="status-badge-pending">ĐÃ KHÓA ĐIỂM</span>
              ) : isWarning ? (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold"
                  style={{
                    backgroundColor: 'var(--status-danger-bg)',
                    color: 'var(--status-danger)',
                    border: '1px solid var(--status-danger-border)',
                  }}
                >
                  <ShieldAlert className="w-3 h-3" /> CẦN XỬ LÝ
                </span>
              ) : (
                <span className="status-badge-approved">
                  <CheckCircle2 className="w-3 h-3" /> ĐANG HOẠT ĐỘNG
                </span>
              )}
            </div>
            <h3 className="text-[15px] font-semibold text-[var(--text-primary)] mt-1.5 truncate">
              {event.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-icon-subtle"
            aria-label="Đóng ngăn kéo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="drawer-body">
          {/* Location & Team Meta */}
          <div className="p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-page)] space-y-2 text-xs">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[var(--text-primary)]">{event.locationName}</div>
                <div className="text-[var(--text-muted)]">{event.district}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-color)]">
              <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <Users className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span className="tabular-nums">{event.membersCount} thành viên</span>
              </div>
              <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span className="tabular-nums">{event.timeAgo}</span>
              </div>
            </div>
            <div className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
              GPS: {event.lat.toFixed(5)}, {event.lng.toFixed(5)} · Geofence {event.geofenceRadiusMeters}m
            </div>
          </div>

          {/* Dual Verification Telemetry */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Kiểm tra Xác thực kép (Anti-Cheat)
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <div
                className="p-2.5 rounded-lg border text-xs"
                style={{
                  borderColor: isGeofenceOk
                    ? 'var(--status-success-border)'
                    : 'var(--status-danger-border)',
                  backgroundColor: isGeofenceOk
                    ? 'var(--status-success-bg)'
                    : 'var(--status-danger-bg)',
                }}
              >
                <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <Radar className="w-3.5 h-3.5" />
                  <span>Haversine GPS</span>
                </div>
                <div
                  className="text-base font-bold tabular-nums mt-1"
                  style={{
                    color: isGeofenceOk ? 'var(--status-success)' : 'var(--status-danger)',
                  }}
                >
                  {event.haversineMeters}m
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {isGeofenceOk
                    ? `Hợp lệ (≤ ${event.geofenceRadiusMeters}m)`
                    : `Vượt ngưỡng (> ${event.geofenceRadiusMeters}m)`}
                </div>
              </div>

              <div
                className="p-2.5 rounded-lg border text-xs"
                style={{
                  borderColor: isQrOk
                    ? 'var(--status-success-border)'
                    : 'var(--status-warning-border)',
                  backgroundColor: isQrOk
                    ? 'var(--status-success-bg)'
                    : 'var(--status-warning-bg)',
                }}
              >
                <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Dynamic QR (20s)</span>
                </div>
                <div
                  className="text-base font-bold tabular-nums mt-1"
                  style={{
                    color: isQrOk ? 'var(--status-success)' : 'var(--status-warning)',
                  }}
                >
                  {isQrOk ? 'Hợp lệ' : event.qrStatus === 'expired' ? 'Hết hạn' : 'Sai mã'}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                  Token age: {event.qrAgeSeconds}s / 20s
                </div>
              </div>
            </div>
          </div>

          {/* Summary Note */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
              Tóm tắt trạng thái
            </h4>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)]">
              {event.summary}
            </p>
          </div>

          {/* GPS Coordinate History Timeline */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Lịch sử tọa độ GPS gần nhất
            </h4>
            <div className="border border-[var(--border-color)] rounded-lg divide-y divide-[var(--border-subtle)] overflow-hidden">
              {event.pings.map((ping, idx) => {
                const overLimit = ping.distanceMeters > event.geofenceRadiusMeters;
                return (
                  <div
                    key={idx}
                    className="px-3 py-2 bg-[var(--bg-card)] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--text-primary)] truncate">
                        {ping.note}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                        {ping.lat.toFixed(5)}, {ping.lng.toFixed(5)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className="font-semibold tabular-nums text-[11.5px]"
                        style={{
                          color: overLimit ? 'var(--status-danger)' : 'var(--status-success)',
                        }}
                      >
                        {ping.distanceMeters}m
                      </div>
                      <div className="text-[10.5px] text-[var(--text-light)] tabular-nums">
                        {ping.time}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Quick Actions */}
        <div className="drawer-footer">
          <button
            type="button"
            onClick={() => onFocusMap(event)}
            className="btn-secondary"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Định vị bản đồ</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleLock(event.id)}
            className="btn-danger-outline"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{isLocked ? 'Mở khóa điểm' : 'Khóa điểm'}</span>
          </button>

          {isWarning && (
            <button
              type="button"
              onClick={() => onResolve(event.id)}
              className="btn-primary"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Đã xử lý</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
