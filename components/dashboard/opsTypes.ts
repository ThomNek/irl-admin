export type OpsCategory = 'group' | 'solo' | 'alert';

export type OpsStatus = 'active' | 'warning' | 'resolved' | 'locked';

export interface CoordinatePing {
  time: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  note: string;
}

export interface OpsEventRecord {
  id: string;
  title: string;
  locationName: string;
  district: string;
  category: OpsCategory;
  status: OpsStatus;
  severity?: 'high' | 'medium' | 'normal';
  membersCount: number;
  lat: number;
  lng: number;
  geofenceRadiusMeters: number;
  haversineMeters: number;
  qrStatus: 'valid' | 'expired' | 'mismatch';
  qrAgeSeconds: number;
  summary: string;
  timeAgo: string;
  chestLabel?: string;
  pings: CoordinatePing[];
}

export interface DualAuthLogItem {
  id: string;
  eventId: string;
  actor: string;
  locationName: string;
  haversineMeters: number;
  qrValid: boolean;
  qrSeconds: number;
  result: 'verified' | 'blocked';
  reason: string;
  timestamp: string;
}
