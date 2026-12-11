'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Clock, Package } from 'lucide-react';

export default function ItemDetailPlaceholderPage() {
  const params = useParams();
  const itemId = typeof params?.id === 'string' ? decodeURIComponent(params.id) : '';

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center gap-2.5">
          <Link href="/items" className="btn-secondary">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại</span>
          </Link>
          <h1 className="page-title">Chi tiết vật phẩm</h1>
          {itemId && <span className="item-id-badge">{itemId}</span>}
        </div>
      </div>

      <div className="placeholder-card">
        <div className="placeholder-icon-wrapper">
          <Package className="placeholder-icon" />
        </div>
        <h2 className="placeholder-title">Trang chi tiết vật phẩm ({itemId || '...'})</h2>
        <p className="placeholder-desc">
          Khu vực xem và chỉnh sửa chi tiết chỉ số, cốt truyện, công thức ghép mảnh và ảnh minh họa sẽ được triển khai tại đây.
        </p>
        <div className="placeholder-badge">
          <Clock className="w-3.5 h-3.5" />
          <span>Chưa triển khai · Sẽ cập nhật sau</span>
        </div>
      </div>
    </div>
  );
}
