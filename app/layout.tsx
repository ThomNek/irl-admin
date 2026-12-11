import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '../components/common/ThemeContext';
import { Header } from '../components/layout/Header';
import { Sidebar } from '../components/layout/Sidebar';
import { siteConfig } from '../config/siteConfig';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: `${siteConfig.name} | Trung Tâm Điều Hành Vận Hành`,
  description: siteConfig.description,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" data-theme="light" className={inter.variable}>
      <body>
        <ThemeProvider>
          <div className="admin-app-root">
            {/* Top Fixed Header */}
            <Header />

            {/* Main Area: Left Sidebar + Right Content */}
            <div className="admin-body-container">
              <Sidebar />
              <main className="admin-main-content">
                {children}
              </main>
            </div>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
