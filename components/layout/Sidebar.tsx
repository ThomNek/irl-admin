'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Users,
  Compass,
  Gift,
  MapPin,
  Settings,
  X,
  Sparkles,
  Server,
} from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';
import { useTheme } from '../common/ThemeContext';

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const { isSidebarOpen, closeSidebar } = useTheme();

  const getIcon = (type: string) => {
    const iconProps = { className: 'sidebar-icon' };
    switch (type) {
      case 'statistics':
        return <BarChart3 {...iconProps} />;
      case 'accounts':
        return <Users {...iconProps} />;
      case 'activities':
        return <Compass {...iconProps} />;
      case 'items':
        return <Gift {...iconProps} />;
      case 'locations':
        return <MapPin {...iconProps} />;
      case 'settings':
        return <Settings {...iconProps} />;
      default:
        return <Sparkles {...iconProps} />;
    }
  };

  const navGroups: { title: string; ids: string[] }[] = [
    { title: 'Vận hành', ids: ['statistics'] },
    { title: 'Quản lý dữ liệu', ids: ['accounts', 'activities', 'items', 'locations'] },
    { title: 'Hệ thống', ids: ['settings'] },
  ];

  return (
    <>
      {isSidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <aside className={`admin-sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-mobile-header">
          <div className="sidebar-brand-mobile">
            <img src={siteConfig.logo} alt="Logo" className="sidebar-logo-img" />
            <span className="sidebar-brand-name">{siteConfig.shortName}</span>
          </div>
          <button
            onClick={closeSidebar}
            className="sidebar-close-btn"
            aria-label="Đóng menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="sidebar-nav-scroll">
          {navGroups.map((group) => {
            const items = siteConfig.navigation.filter((n) => group.ids.includes(n.id));
            if (items.length === 0) return null;

            return (
              <div key={group.title} className="sidebar-group">
                <div className="sidebar-section-title">{group.title}</div>
                <nav className="sidebar-nav">
                  {items.map((item) => {
                    const isActive =
                      pathname === item.path || (item.path === '/statistics' && pathname === '/');
                    return (
                      <Link
                        key={item.id}
                        href={item.path}
                        onClick={closeSidebar}
                        className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                      >
                        <div className="sidebar-item-left">
                          {getIcon(item.icon)}
                          <span className="sidebar-item-label">{item.title}</span>
                        </div>
                        {item.badge === 'Live' && isActive ? (
                          <span className="sidebar-badge badge-active">Live</span>
                        ) : isActive ? (
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: 'var(--brand-blue)' }}
                          />
                        ) : null}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            );
          })}
        </div>

        {/* Minimalist 1-line Footer */}
        <div className="sidebar-footer">
          <div className="flex items-center gap-2 px-2 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <Server className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
            <span className="truncate">Máy chủ InRealLife</span>
            <span className="system-dot ml-auto shrink-0" title="Hoạt động bình thường" />
          </div>
        </div>
      </aside>
    </>
  );
};
