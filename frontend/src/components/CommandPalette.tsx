'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, LayoutDashboard, Building2, BookOpen, Sparkles, KeyRound,
  Compass, ListOrdered, PenTool, Share2, Calendar, FolderKanban,
  Cpu, BarChart3, Settings, Wand2, ArrowRight
} from 'lucide-react';
import styles from './CommandPalette.module.scss';

interface CommandItem {
  id: string;
  label: string;
  description: string;
  href: string;
  group: string;
  icon: React.ElementType;
}

const COMMAND_ITEMS: CommandItem[] = [
  { id: 'dashboard', label: 'Dashboard', description: 'Overview, KPIs & quick workflows', href: '/', group: 'Core Platform', icon: LayoutDashboard },
  { id: 'brands', label: 'Brand Profiles', description: 'Manage brand voice, tone & industry', href: '/brands', group: 'Core Platform', icon: Building2 },
  { id: 'references', label: 'Reference Library', description: 'Upload & index knowledge in Qdrant', href: '/references', group: 'Core Platform', icon: BookOpen },
  { id: 'research', label: 'Research & RAG', description: 'Query grounded reference insights', href: '/research', group: 'Intelligence & Planning', icon: Sparkles },
  { id: 'keywords', label: 'Keyword Research', description: '10-category SEO keyword engine', href: '/keywords', group: 'Intelligence & Planning', icon: KeyRound },
  { id: 'topics', label: 'Topic Generator', description: 'Discover high-impact content topics', href: '/topics', group: 'Intelligence & Planning', icon: Compass },
  { id: 'outlines', label: 'Content Outlines', description: 'Structure articles before writing', href: '/outlines', group: 'Intelligence & Planning', icon: ListOrdered },
  { id: 'pipeline', label: 'Autonomous Pipeline', description: 'End-to-end 10-step content automation', href: '/pipeline', group: 'Studio & Publishing', icon: Wand2 },
  { id: 'writer', label: 'Blog & Article Writer', description: 'Write SEO-optimized long-form articles', href: '/writer', group: 'Studio & Publishing', icon: PenTool },
  { id: 'social', label: 'Social Media Studio', description: 'LinkedIn, IG carousels & X threads', href: '/social', group: 'Studio & Publishing', icon: Share2 },
  { id: 'calendar', label: 'Content Calendar', description: 'Schedule & manage publishing', href: '/calendar', group: 'Studio & Publishing', icon: Calendar },
  { id: 'library', label: 'Content Library', description: 'Browse all generated assets', href: '/library', group: 'Studio & Publishing', icon: FolderKanban },
  { id: 'models', label: 'AI Model Settings', description: 'Configure Gemini, OpenAI & Claude', href: '/models', group: 'Administration', icon: Cpu },
  { id: 'analytics', label: 'Usage & Analytics', description: 'Token usage, cost & performance', href: '/analytics', group: 'Administration', icon: BarChart3 },
  { id: 'settings', label: 'Settings', description: 'Workspace & API preferences', href: '/settings', group: 'Administration', icon: Settings },
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMAND_ITEMS;
    return COMMAND_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        router.push(filtered[selectedIndex].href);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, filtered, selectedIndex, router, onClose]);

  if (!open) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.searchBar}>
          <Search size={18} color="#64748b" />
          <input
            autoFocus
            type="text"
            placeholder="Jump to studio, workflow, or settings..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className={styles.kbd}>ESC</span>
        </div>

        <div className={styles.results}>
          {filtered.length === 0 ? (
            <div className={styles.empty}>No matching studios or workflows found.</div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={`${styles.item} ${idx === selectedIndex ? styles.selected : ''}`}
                  onClick={() => {
                    router.push(item.href);
                    onClose();
                  }}
                >
                  <div className={styles.itemLeft}>
                    <Icon size={16} />
                    <div>
                      <div className={styles.itemTitle}>{item.label}</div>
                      <div className={styles.itemDesc}>{item.description}</div>
                    </div>
                  </div>
                  <ArrowRight size={14} opacity={0.6} />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
