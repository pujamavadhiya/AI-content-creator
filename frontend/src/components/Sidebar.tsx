'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, Building2, BookOpen, Sparkles, KeyRound,
  Compass, ListOrdered, PenTool, Share2, Calendar,
  FolderKanban, Cpu, BarChart3, Settings, LogOut, Wand2, Users,
  ChevronDown, ChevronRight
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiClient } from '@/lib/api';
import styles from './Sidebar.module.scss';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeClientId = searchParams.get('clientId');
  const { user } = useApp();
  const [socialOpen, setSocialOpen] = useState(true);
  const [socialClients, setSocialClients] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('sevencore_token') : null;
    if (!token) return;
    axios
      .get(`${API_BASE}/api/social-clients`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setSocialClients(res.data || []))
      .catch(() => {});
  }, [pathname]);

  const navigationGroups = [
    {
      title: 'Core Platform',
      items: [
        { label: 'Dashboard', href: '/', icon: LayoutDashboard },
        { label: 'Brand Profiles', href: '/brands', icon: Building2 },
        { label: 'Reference Library', href: '/references', icon: BookOpen },
      ]
    },
    {
      title: 'Intelligence & Planning',
      items: [
        { label: 'Research & RAG', href: '/research', icon: Sparkles },
        { label: 'Keyword Research', href: '/keywords', icon: KeyRound },
        { label: 'Topic Generator', href: '/topics', icon: Compass },
        { label: 'Content Outlines', href: '/outlines', icon: ListOrdered },
      ]
    },
    {
      title: 'Studio & Publishing',
      items: [
        { label: 'Autonomous Pipeline', href: '/pipeline', icon: Wand2 },
        { label: 'Blog & Article Writer', href: '/writer', icon: PenTool },
        { label: 'Social Media Studio', href: '/social', icon: Share2 },
        { label: 'Content Calendar', href: '/calendar', icon: Calendar },
        { label: 'Content Library', href: '/library', icon: FolderKanban },
      ]
    },
    {
      title: 'Administration',
      items: [
        ...(user?.role === 'super_admin' || user?.role === 'admin'
          ? [{ label: 'User & Team', href: '/team', icon: Users }]
          : []),
        { label: 'AI Model Settings', href: '/models', icon: Cpu },
        { label: 'Usage & Analytics', href: '/analytics', icon: BarChart3 },
        { label: 'Settings', href: '/settings', icon: Settings },
      ]
    }
  ];

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brandHeader}>
        <div className={styles.logoIcon}>S</div>
        <span className={styles.brandName}>Sevencore AI</span>
        <span className={styles.badgePro}>Enterprise</span>
      </div>

      <nav className={styles.navSection}>
        {navigationGroups.map((group, gIdx) => (
          <div key={gIdx}>
            <div className={styles.sectionTitle}>{group.title}</div>
            {group.items.map((item, idx) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
              if (item.href === '/social') {
                return (
                  <div key={idx}>
                    <div
                      className={`${styles.navItem} ${isActive && !activeClientId ? styles.active : ''}`}
                      style={{ justifyContent: 'space-between', cursor: 'pointer' }}
                      onClick={() => setSocialOpen((p) => !p)}
                    >
                      <Link href={item.href} style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
                        <Icon className={styles.icon} />
                        <span>{item.label}</span>
                      </Link>
                      {socialOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </div>
                    {socialOpen && socialClients.length > 0 && (
                      <div style={{ paddingLeft: 28, display: 'flex', flexDirection: 'column', gap: 2, marginTop: 2, marginBottom: 4 }}>
                        {socialClients.map((client) => (
                          <Link
                            key={client.id}
                            href={`/social?clientId=${client.id}`}
                            className={`${styles.navItem} ${activeClientId === client.id ? styles.active : ''}`}
                            style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          >
                            <span>• {client.name}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <Link
                  key={idx}
                  href={item.href}
                  className={`${styles.navItem} ${isActive ? styles.active : ''}`}
                >
                  <Icon className={styles.icon} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className={styles.footer}>
        <div className={styles.avatar}>
          {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
        </div>
        <div className={styles.userInfo}>
          <div className={styles.userName}>{user?.full_name || 'Admin User'}</div>
          <div className={styles.userRole}>{user?.role || 'Super Admin'}</div>
        </div>
        <button
          onClick={() => apiClient.logout()}
          title="Sign out"
          style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
};

