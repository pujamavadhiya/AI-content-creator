'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  const isAuthPage = pathname === '/login';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('sevencore_token');
    if (!token && !isAuthPage) {
      router.replace('/login');
      return;
    }
    setChecked(true);
  }, [pathname, isAuthPage, router]);

  if (isAuthPage) {
    return <>{children}</>;
  }

  if (!checked) {
    return null;
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f8fafc' }}>
      <Sidebar />
      <div style={{ flex: 1, marginLeft: 260, display: 'flex', flexDirection: 'column', minWidth: 0, maxWidth: 'calc(100vw - 260px)', overflowX: 'hidden' }}>
        <Topbar />
        <main style={{ marginTop: 64, padding: '24px 32px', flex: 1, maxWidth: 1400, width: '100%', marginInline: 'auto', boxSizing: 'border-box', minWidth: 0 }}>
          {children}
        </main>
      </div>
    </div>
  );
};
