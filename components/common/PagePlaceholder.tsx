'use client';

import React from 'react';
import Link from 'next/link';
import { 
  FolderKanban, 
  Clock, 
  Sparkles, 
  Plus, 
  Filter, 
  Download, 
  Search,
  Layers
} from 'lucide-react';

interface PagePlaceholderProps {
  title: string;
  description: string;
  categoryName?: string;
  stats?: { label: string; value: string | number }[];
}

export const PagePlaceholder: React.FC<PagePlaceholderProps> = ({
  title,
  description,
  categoryName = 'Trang quản trị',
  stats = [
    { label: 'Tổng bản ghi', value: '---' },
    { label: 'Đang hoạt động', value: '---' },
    { label: 'Cần xử lý', value: '0' },
  ],
}) => {
  return (
    <div className="page-container">
      {/* 1. Breadcrumbs */}
      <div className="page-breadcrumb">
        <Link href="/statistics" className="breadcrumb-link">Trang chủ</Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">{title}</span>
      </div>

      {/* 2. Page Header & Toolbar */}
      <div className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{description}</p>
        </div>

        <div className="page-header-actions">
          <button className="btn-secondary" title="Bộ lọc">
            <Filter className="w-4 h-4" />
            <span>Bộ lọc</span>
          </button>
          <button className="btn-secondary" title="Xuất dữ liệu">
            <Download className="w-4 h-4" />
            <span>Xuất file</span>
          </button>
          <button className="btn-primary" title="Thêm mới">
            <Plus className="w-4 h-4" />
            <span>Thêm mới</span>
          </button>
        </div>
      </div>

      {/* 3. Stat Cards Outline */}
      <div className="stat-cards-grid">
        {stats.map((st, idx) => (
          <div key={idx} className="stat-card">
            <div className="stat-card-label">{st.label}</div>
            <div className="stat-card-value">{st.value}</div>
          </div>
        ))}
      </div>

      {/* 4. Main Placeholder Content Box */}
      <div className="placeholder-card">
        <div className="placeholder-icon-wrapper">
          <Layers className="placeholder-icon" />
        </div>
        <h2 className="placeholder-title">Nội dung {title}</h2>
        <p className="placeholder-desc">
          Khu vực hiển thị danh sách, bộ lọc nâng cao và các thao tác nghiệp vụ cho phân hệ {title}.
        </p>
        <div className="placeholder-badge">
          <Clock className="w-4 h-4" />
          <span>Tính năng đang phát triển & sẽ cập nhật sau</span>
        </div>
      </div>
    </div>
  );
};
