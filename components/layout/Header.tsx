'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Search,
  Bell,
  Sun,
  Moon,
  Menu,
  ChevronDown,
  LogOut,
  LogIn,
  User,
} from 'lucide-react';
import { siteConfig, mockNotifications } from '../../config/siteConfig';
import { useTheme } from '../common/ThemeContext';

export const Header: React.FC = () => {
  const pathname = usePathname();
  const { theme, toggleTheme, toggleSidebar, isAuthenticated, login, logout } = useTheme();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const unreadCount = mockNotifications.filter((n) => n.isUnread).length;

  const currentRoute = siteConfig.navigation.find(
    (item) => pathname === item.path || (item.path === '/statistics' && pathname === '/')
  );
  const currentTitle = currentRoute ? currentRoute.title : 'Tổng quan vận hành';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <header className="admin-header">
      {/* 1. Left: Mobile Toggle + Brand + Active Route Breadcrumb */}
      <div className="header-left">
        <button
          onClick={toggleSidebar}
          className="header-mobile-toggle"
          aria-label="Mở menu điều hướng"
        >
          <Menu className="w-4 h-4" />
        </button>

        <Link href="/statistics" className="header-brand">
          <img
            src={siteConfig.logo}
            alt="Logo"
            className="header-logo-img"
          />
          <div className="header-brand-info">
            <span className="header-brand-title">InRealLife</span>
          </div>
        </Link>

        <span className="header-crumb-sep">/</span>
        <span className="header-crumb-current">{currentTitle}</span>
      </div>

      {/* 2. Middle: Quick Search Bar with Ctrl+K Shortcut */}
      <div className="header-center">
        <div className="search-box">
          <Search className="search-icon" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Tìm nhanh tài khoản, hoạt động, địa điểm..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          <kbd className="search-kbd">Ctrl K</kbd>
        </div>
      </div>

      {/* 3. Right: Live Indicator + Notifications + Theme Toggle + Admin Profile */}
      <div className="header-right">
        <div className="header-live-badge" title="Hệ thống đồng bộ thời gian thực">
          <span className="pulse-dot"></span>
          <span>Live</span>
        </div>

        {/* Notifications Dropdown */}
        <div className="notif-wrapper">
          <button
            onClick={() => {
              setIsNotifOpen(!isNotifOpen);
              setIsUserMenuOpen(false);
            }}
            className="header-icon-btn"
            aria-label="Xem thông báo"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
          </button>

          {isNotifOpen && (
            <div className="header-dropdown notif-dropdown">
              <div className="dropdown-header">
                <span className="dropdown-title">Thông báo hệ thống</span>
                <span className="dropdown-subtitle">{unreadCount} tin mới</span>
              </div>
              <div className="notif-list">
                {mockNotifications.map((n) => (
                  <div key={n.id} className={`notif-item ${n.isUnread ? 'unread' : ''}`}>
                    <div className="notif-item-title">{n.title}</div>
                    <div className="notif-item-msg">{n.message}</div>
                    <div className="notif-item-time">{n.time}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Dark / Light Mode Switch */}
        <div className="theme-toggle-container" title="Chuyển đổi giao diện Sáng / Tối">
          <Sun className={`theme-icon sun ${theme === 'light' ? 'active' : ''}`} />
          <button
            onClick={toggleTheme}
            className={`theme-switch ${theme === 'dark' ? 'dark' : ''}`}
            aria-label="Chuyển chế độ sáng tối"
          >
            <span className="switch-thumb"></span>
          </button>
          <Moon className={`theme-icon moon ${theme === 'dark' ? 'active' : ''}`} />
        </div>

        <div className="header-divider"></div>

        {/* Admin Account & Auth Menu */}
        <div className="user-wrapper">
          <button
            onClick={() => {
              setIsUserMenuOpen(!isUserMenuOpen);
              setIsNotifOpen(false);
            }}
            className="user-profile-btn"
            aria-label="Menu tài khoản quản trị"
          >
            <img
              src={siteConfig.adminUser.avatar}
              alt="Admin Avatar"
              className="user-avatar"
            />
            <div className="user-info-text">
              <span className="user-name">{siteConfig.adminUser.name}</span>
              <span className="user-role">{siteConfig.adminUser.role}</span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 user-chevron" />
          </button>

          {isUserMenuOpen && (
            <div className="header-dropdown user-dropdown">
              <div className="dropdown-header">
                <div>
                  <div className="dropdown-user-name">{siteConfig.adminUser.name}</div>
                  <div className="dropdown-user-email">{siteConfig.adminUser.email}</div>
                </div>
              </div>

              <div className="dropdown-menu-list">
                <Link
                  href="/settings"
                  onClick={() => setIsUserMenuOpen(false)}
                  className="dropdown-menu-item"
                >
                  <User className="w-4 h-4" />
                  <span>Hồ sơ tài khoản</span>
                </Link>

                <div className="dropdown-divider"></div>

                {isAuthenticated ? (
                  <button
                    onClick={() => {
                      logout();
                      setIsUserMenuOpen(false);
                    }}
                    className="dropdown-menu-item logout-item"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Đăng xuất tài khoản</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      login();
                      setIsUserMenuOpen(false);
                    }}
                    className="dropdown-menu-item login-item"
                  >
                    <LogIn className="w-4 h-4 text-emerald-500" />
                    <span>Đăng nhập lại</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
