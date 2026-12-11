'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, LogIn, Lock, Mail, ArrowRight } from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';
import { useTheme } from '../../components/common/ThemeContext';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useTheme();
  const [email, setEmail] = useState('admin@inreallife.vn');
  const [password, setPassword] = useState('••••••••');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    login();
    router.push('/statistics');
  };

  return (
    <div className="login-page-container">
      <div className="login-card">
        <div className="login-header">
          <img src={siteConfig.logo} alt="Logo" className="login-logo" />
          <h1 className="login-title">Đăng Nhập Quản Trị</h1>
          <p className="login-desc">{siteConfig.name} - Hệ sinh thái điều hành IRL</p>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          <div className="form-group">
            <label className="form-label">Email quản trị viên</label>
            <div className="input-with-icon">
              <Mail className="input-icon" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
                placeholder="admin@inreallife.vn"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Mật khẩu</label>
            <div className="input-with-icon">
              <Lock className="input-icon" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                placeholder="Nhập mật khẩu"
              />
            </div>
          </div>

          <button type="submit" className="login-btn">
            <span>Đăng Nhập Vào Hệ Thống</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="login-footer">
          <Link href="/statistics" className="login-skip-link">
            Quay lại trang quản trị &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
