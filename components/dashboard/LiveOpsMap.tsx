'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin,
  Users,
  User,
  ShieldAlert,
  Plus,
  Minus,
  Crosshair,
  Box,
  Layers,
} from 'lucide-react';
import { OpsCategory, OpsEventRecord } from './opsTypes';

interface LiveOpsMapProps {
  events: OpsEventRecord[];
  selectedId: string | null;
  focusTarget: { lat: number; lng: number; zoom?: number; nonce: number } | null;
  onSelectEvent: (event: OpsEventRecord) => void;
}

const TILE_SIZE = 256;

// Web Mercator projection helpers
function latLngToWorldPx(lat: number, lng: number, zoom: number) {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * scale;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function worldPxToLatLng(x: number, y: number, zoom: number) {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat, lng };
}

export const LiveOpsMap: React.FC<LiveOpsMapProps> = ({
  events,
  selectedId,
  focusTarget,
  onSelectEvent,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<'all' | OpsCategory>('all');
  const [center, setCenter] = useState({ lat: 10.7798, lng: 106.6992 }); // Trung tâm TP.HCM
  const [zoom, setZoom] = useState(14);
  const [viewportSize, setViewportSize] = useState({ width: 760, height: 390 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; centerLat: number; centerLng: number } | null>(null);

  useEffect(() => {
    const updateSize = () => {
      if (viewportRef.current) {
        setViewportSize({
          width: viewportRef.current.clientWidth || 760,
          height: viewportRef.current.clientHeight || 390,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (focusTarget) {
      setCenter({ lat: focusTarget.lat, lng: focusTarget.lng });
      if (focusTarget.zoom) {
        setZoom(focusTarget.zoom);
      }
    }
  }, [focusTarget]);

  const filteredEvents = useMemo(() => {
    if (filter === 'all') return events;
    return events.filter((ev) => ev.category === filter);
  }, [events, filter]);

  const centerWorld = useMemo(
    () => latLngToWorldPx(center.lat, center.lng, zoom),
    [center.lat, center.lng, zoom]
  );

  // Compute visible OSM tiles around current viewport
  const tiles = useMemo(() => {
    const halfW = viewportSize.width / 2;
    const halfH = viewportSize.height / 2;
    const minTileX = Math.floor((centerWorld.x - halfW) / TILE_SIZE) - 1;
    const maxTileX = Math.floor((centerWorld.x + halfW) / TILE_SIZE) + 1;
    const minTileY = Math.floor((centerWorld.y - halfH) / TILE_SIZE) - 1;
    const maxTileY = Math.floor((centerWorld.y + halfH) / TILE_SIZE) + 1;
    const maxIndex = Math.pow(2, zoom);

    const list: { key: string; url: string; left: number; top: number }[] = [];
    for (let tx = minTileX; tx <= maxTileX; tx++) {
      for (let ty = minTileY; ty <= maxTileY; ty++) {
        if (ty < 0 || ty >= maxIndex) continue;
        const wrappedX = ((tx % maxIndex) + maxIndex) % maxIndex;
        const left = tx * TILE_SIZE - centerWorld.x + halfW;
        const top = ty * TILE_SIZE - centerWorld.y + halfH;
        list.push({
          key: `${zoom}-${tx}-${ty}`,
          url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`,
          left,
          top,
        });
      }
    }
    return list;
  }, [centerWorld, viewportSize, zoom]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      centerLat: center.lat,
      centerLng: center.lng,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const startWorld = latLngToWorldPx(
      dragStartRef.current.centerLat,
      dragStartRef.current.centerLng,
      zoom
    );
    const nextLatLng = worldPxToLatLng(startWorld.x - dx, startWorld.y - dy, zoom);
    setCenter(nextLatLng);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleRecenter = () => {
    setCenter({ lat: 10.7798, lng: 106.6992 });
    setZoom(14);
  };

  const alertCount = events.filter((e) => e.category === 'alert' && e.status === 'warning').length;

  return (
    <section className="surface-panel">
      {/* Header + Inline Map Filter (Zero clutter) */}
      <div className="panel-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '10px' }}>
        <h2 className="panel-title" style={{ fontSize: '14.5px' }}>Bản đồ thực địa</h2>

        <div className="segment-group" role="tablist" aria-label="Bộ lọc bản đồ">
          <button
            onClick={() => setFilter('all')}
            className={`segment-btn ${filter === 'all' ? 'active' : ''}`}
          >
            Tất cả <span className="tabular-nums">({events.length})</span>
          </button>
          <button
            onClick={() => setFilter('group')}
            className={`segment-btn ${filter === 'group' ? 'active' : ''}`}
          >
            Nhóm
          </button>
          <button
            onClick={() => setFilter('solo')}
            className={`segment-btn ${filter === 'solo' ? 'active' : ''}`}
          >
            Săn đơn
          </button>
          <button
            onClick={() => setFilter('alert')}
            className={`segment-btn ${filter === 'alert' ? 'active-danger' : ''}`}
          >
            Cảnh báo <span className="tabular-nums">({alertCount})</span>
          </button>
        </div>
      </div>

      {/* Interactive OSM Viewport */}
      <div
        ref={viewportRef}
        className="osm-map-viewport"
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* Real OpenStreetMap Tile Layer */}
        <div className="osm-tiles-layer">
          {tiles.map((tile) => (
            <img
              key={tile.key}
              src={tile.url}
              alt=""
              draggable={false}
              style={{
                position: 'absolute',
                left: `${tile.left}px`,
                top: `${tile.top}px`,
                width: `${TILE_SIZE}px`,
                height: `${TILE_SIZE}px`,
                maxWidth: 'none',
              }}
            />
          ))}
        </div>

        {/* Live Markers & 50m Geofence Rings */}
        {filteredEvents.map((ev) => {
          const pt = latLngToWorldPx(ev.lat, ev.lng, zoom);
          const left = pt.x - centerWorld.x + viewportSize.width / 2;
          const top = pt.y - centerWorld.y + viewportSize.height / 2;

          if (
            left < -60 ||
            left > viewportSize.width + 60 ||
            top < -60 ||
            top > viewportSize.height + 60
          ) {
            return null;
          }

          const isSelected = selectedId === ev.id;
          const isAlert = ev.category === 'alert' && ev.status === 'warning';
          const isLocked = ev.status === 'locked';

          // Visual radius scaling smoothly with zoom level
          const metersPerPixel =
            (156543.03392 * Math.cos((ev.lat * Math.PI) / 180)) / Math.pow(2, zoom);
          const ringPx = Math.max(44, Math.min(110, (ev.geofenceRadiusMeters * 2) / metersPerPixel));

          const pinBg = isLocked
            ? '#64748b'
            : isAlert
            ? '#dc2626'
            : ev.category === 'group'
            ? '#2563eb'
            : '#059669';

          const ringColor = isLocked
            ? 'rgba(100, 116, 139, 0.14)'
            : isAlert
            ? 'rgba(220, 38, 38, 0.16)'
            : ev.category === 'group'
            ? 'rgba(37, 99, 235, 0.14)'
            : 'rgba(5, 150, 105, 0.14)';

          const ringBorder = isLocked
            ? '1px dashed #64748b'
            : isAlert
            ? '1.5px dashed #dc2626'
            : ev.category === 'group'
            ? '1.5px dashed #2563eb'
            : '1.5px dashed #059669';

          return (
            <button
              key={ev.id}
              type="button"
              onClick={() => onSelectEvent(ev)}
              className={`map-marker-btn ${isSelected ? 'selected' : ''}`}
              style={{ left: `${left}px`, top: `${top}px` }}
              title={`${ev.title} — ${ev.locationName}`}
            >
              {/* 50m Geofence Ring */}
              <span
                className="geofence-ring"
                style={{
                  width: `${ringPx}px`,
                  height: `${ringPx}px`,
                  backgroundColor: ringColor,
                  border: ringBorder,
                }}
              />

              {/* Pin Core */}
              <span
                className={`marker-pin-core ${isAlert ? 'marker-pulse-danger' : ''}`}
                style={{ backgroundColor: pinBg }}
              >
                {isAlert ? (
                  <ShieldAlert className="w-3.5 h-3.5" />
                ) : ev.category === 'group' ? (
                  <Users className="w-3.5 h-3.5" />
                ) : (
                  <Box className="w-3.5 h-3.5" />
                )}
              </span>

              {/* Compact Label */}
              <span
                className="marker-label-chip"
                style={
                  isSelected
                    ? { borderColor: pinBg, color: pinBg }
                    : isAlert
                    ? { borderColor: '#fecaca', color: '#dc2626' }
                    : undefined
                }
              >
                {ev.title}
              </span>
            </button>
          );
        })}

        {/* Zoom & Recenter Controls */}
        <div className="osm-map-controls">
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={() => setZoom((z) => Math.min(17, z + 1))}
            title="Phóng to"
            aria-label="Phóng to bản đồ"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={() => setZoom((z) => Math.max(11, z - 1))}
            title="Thu nhỏ"
            aria-label="Thu nhỏ bản đồ"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={handleRecenter}
            title="Về trung tâm giám sát"
            aria-label="Về trung tâm giám sát"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Map Legend */}
        <div className="osm-map-legend">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
            <span>Nhóm đang check-in</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            <span>Rương / Săn đơn</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
            <span>Cảnh báo / Lệch GPS</span>
          </span>
        </div>

        {/* Live Coordinates & OSM Attribution */}
        <div className="osm-map-attribution">
          {center.lat.toFixed(4)}, {center.lng.toFixed(4)} · Z{zoom} · © OpenStreetMap
        </div>
      </div>
    </section>
  );
};
