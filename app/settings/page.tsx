import React from 'react';
import { PagePlaceholder } from '../../components/common/PagePlaceholder';

export const metadata = {
  title: 'Cài đặt hệ thống | InRealLife Admin',
};

export default function SettingsPage() {
  return (
    <PagePlaceholder
      title="Cài đặt hệ thống"
      description="Cấu hình tham số bán kính Radar (GPS Geofence), thuật toán ghép đội săn và phân quyền quản trị viên."
      stats={[
        { label: 'Bán kính Radar mặc định', value: '3,000m' },
        { label: 'Giới hạn đội tối đa', value: '6 người' },
        { label: 'Ngưỡng chống bùng hẹn', value: '2 lần' },
      ]}
    />
  );
}
