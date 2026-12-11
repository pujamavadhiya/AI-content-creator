'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, BookMarked, Sparkles, Plus, Search } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CommandPalette } from './CommandPalette';
import styles from './Topbar.module.scss';

export const Topbar: React.FC = () => {
  const { brands, activeBrand, setActiveBrand, activeCollection } = useApp();
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <header className={styles.topbar}>
      <div className={styles.leftSection}>
        <div className={styles.brandSelector}>
          <Building2 size={16} color="#6366f1" />
          <span className={styles.brandLabel}>Active Brand:</span>
          <select
            value={activeBrand?.id || ''}
            onChange={(e) => {
              const b = brands.find((brand) => brand.id === e.target.value);
              setActiveBrand(b || null);
            }}
          >
            {brands.length === 0 ? (
              <option value="">No Brands Created</option>
            ) : (
              brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.industry})
                </option>
              ))
            )}
          </select>
        </div>

        {activeCollection && (
          <div className={styles.collectionPill}>
            <BookMarked size={14} />
            <span>Ref: {activeCollection.name}</span>
          </div>
        )}
      </div>

      <div className={styles.rightSection}>
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 12px',
            borderRadius: 8,
            border: '1px solid #e2e8f0',
            background: '#f8fafc',
            color: '#64748b',
            fontSize: '0.8rem',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          title="Quick Jump (Ctrl+K)"
        >
          <Search size={14} />
          <span>Quick Jump</span>
          <kbd style={{
            fontSize: '0.68rem',
            padding: '1px 5px',
            borderRadius: 4,
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            color: '#475569',
            fontWeight: 600,
          }}>Ctrl+K</kbd>
        </button>

        <div className={styles.aiStatus}>
          <span className={styles.indicator} />
          <span>Gemini AI Connected</span>
        </div>

        <Link href="/writer" className={styles.createBtn}>
          <Plus size={16} />
          <span>Write Blog</span>
        </Link>

        <Link href="/social" className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
          <Sparkles size={14} />
          <span>Social Studio</span>
        </Link>
      </div>
    </header>
    <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
  </>
  );
};

