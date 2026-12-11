'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Sparkles, PenTool, Share2, BookOpen, KeyRound,
  ArrowRight, CheckCircle2, Circle, Calendar,
  Wand2, Compass, FileText
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiClient } from '@/lib/api';
import { AnalyticsSummary } from '@/types';
import styles from './Dashboard.module.scss';

type WorkflowCategory = 'All' | 'Intelligence' | 'Creation' | 'Publishing';

interface WorkflowCard {
  id: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  category: Exclude<WorkflowCategory, 'All'>;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}

const WORKFLOWS: WorkflowCard[] = [
  {
    id: 'writer',
    title: 'Blog & Article Writer',
    description: 'Produce comprehensive articles (500-3000w) grounded in your reference documents with inline AI editing tools.',
    href: '/writer',
    cta: 'Open Writer Studio',
    category: 'Creation',
    icon: PenTool,
    iconBg: '#eef2ff',
    iconColor: '#6366f1',
  },
  {
    id: 'social',
    title: 'Multi-Platform Social Studio',
    description: 'Turn one topic into native LinkedIn thought leadership, 7-slide Instagram carousels, and 8-post Twitter/X threads.',
    href: '/social',
    cta: 'Open Social Studio',
    category: 'Creation',
    icon: Share2,
    iconBg: '#ecfdf5',
    iconColor: '#10b981',
  },
  {
    id: 'keywords',
    title: '10-Category Keyword Engine',
    description: 'Discover primary, semantic, long-tail, and question-based keywords mapped directly from reference insights.',
    href: '/keywords',
    cta: 'Explore Keywords',
    category: 'Intelligence',
    icon: KeyRound,
    iconBg: '#fffbeb',
    iconColor: '#f59e0b',
  },
  {
    id: 'pipeline',
    title: 'Autonomous 10-Step Pipeline',
    description: 'Run end-to-end research, keyword clustering, outlining, and multi-format content generation automatically.',
    href: '/pipeline',
    cta: 'Launch Pipeline',
    category: 'Creation',
    icon: Wand2,
    iconBg: '#f3e8ff',
    iconColor: '#9333ea',
  },
  {
    id: 'topics',
    title: 'Topic & Angle Generator',
    description: 'Generate high-intent content angles and viral hooks backed by real-time trend and RAG intelligence.',
    href: '/topics',
    cta: 'Generate Topics',
    category: 'Intelligence',
    icon: Compass,
    iconBg: '#e0f2fe',
    iconColor: '#0284c7',
  },
  {
    id: 'calendar',
    title: 'Content Calendar & Library',
    description: 'Schedule approved articles and social campaigns, and manage all generated assets in one place.',
    href: '/calendar',
    cta: 'Open Calendar',
    category: 'Publishing',
    icon: Calendar,
    iconBg: '#fce7f3',
    iconColor: '#db2777',
  },
];

export default function DashboardPage() {
  const { activeBrand } = useApp();
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [activeCategory, setActiveCategory] = useState<WorkflowCategory>('All');

  useEffect(() => {
    async function loadData() {
      try {
        const sum = await apiClient.getAnalyticsSummary();
        setAnalytics(sum);
      } catch {
        setAnalytics({
          total_references: 0,
          total_collections: 0,
          total_blogs: 0,
          total_social_posts: 0,
          total_keywords: 0,
          total_topics: 0,
          total_calendar_scheduled: 0,
          estimated_api_cost: 0.0,
          total_input_tokens: 0,
          total_output_tokens: 0,
          platform_breakdown: [],
          recent_activities: [],
        });
      }
    }
    loadData();
  }, []);

  const steps = [
    { label: 'Create Brand Profile', href: '/brands', done: Boolean(activeBrand) },
    { label: 'Ingest References', href: '/references', done: (analytics?.total_references || 0) > 0 },
    { label: 'Research Keywords & Topics', href: '/keywords', done: (analytics?.total_keywords || 0) > 0 || (analytics?.total_topics || 0) > 0 },
    { label: 'Generate Content', href: '/writer', done: (analytics?.total_blogs || 0) + (analytics?.total_social_posts || 0) > 0 },
  ];
  const completedSteps = steps.filter((s) => s.done).length;

  const filteredWorkflows =
    activeCategory === 'All'
      ? WORKFLOWS
      : WORKFLOWS.filter((w) => w.category === activeCategory);

  return (
    <div className={styles.dashboard}>
      {/* Hero Banner */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.heroBadge}>
            <Sparkles size={14} color="#e11d48" />
            <span>AI Content Intelligence Platform</span>
          </div>
          <h1 className={styles.heroTitle}>
            {activeBrand ? (
              <>
                {activeBrand.name}. <span style={{ color: '#e11d48' }}>Built to convert.</span>
              </>
            ) : (
              <>
                Real knowledge. Real content.{' '}
                <span style={{ color: '#e11d48' }}>Zero hallucinations.</span>
              </>
            )}
          </h1>
          <p className={styles.heroSubtitle}>
            Ground your marketing in verified reference knowledge. Create SEO-optimized blogs,
            high-converting LinkedIn posts, and multi-platform content campaigns.
          </p>
        </div>

        <div className={styles.heroActions}>
          <Link
            href="/pipeline"
            className="btn-primary"
            style={{
              padding: '12px 24px',
              fontSize: '0.92rem',
              background: '#18181b',
              color: '#ffffff',
              border: '1px solid #18181b',
            }}
          >
            <Sparkles size={17} />
            <span>Start 10-Step Workflow</span>
          </Link>
          <Link
            href="/references"
            className="btn-secondary"
            style={{
              padding: '10px 20px',
              background: '#ffffff',
              color: '#0f172a',
              border: '1px solid #cbd5e1',
            }}
          >
            <BookOpen size={16} />
            <span>Ingest References</span>
          </Link>
        </div>
      </section>

      {/* Interactive Setup Checklist */}
      <section className={styles.onboardingCard}>
        <div className={styles.onboardingHeader}>
          <span className={styles.onboardingTitle}>Workspace Readiness Checklist</span>
          <span className={styles.onboardingProgress}>{completedSteps} of {steps.length} completed</span>
        </div>
        <div className={styles.stepsGrid}>
          {steps.map((step, i) => (
            <Link
              key={step.label}
              href={step.href}
              className={`${styles.stepItem} ${step.done ? styles.stepDone : ''}`}
            >
              {step.done ? (
                <CheckCircle2 size={17} color="#10b981" />
              ) : (
                <Circle size={17} color="#94a3b8" />
              )}
              <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#0f172a' }}>
                {i + 1}. {step.label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Interactive KPI Stats Grid */}
      <section className={styles.statsGrid}>
        <Link href="/references" className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Reference Documents</span>
            <BookOpen size={16} color="#10b981" />
          </div>
          <div className={styles.statValue}>{analytics?.total_references || 0}</div>
          <div className={styles.statMeta} style={{ color: '#10b981' }}>
            <CheckCircle2 size={13} />
            <span>Indexed in Qdrant Vector DB</span>
          </div>
        </Link>

        <Link href="/writer" className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Generated Articles</span>
            <FileText size={16} color="#6366f1" />
          </div>
          <div className={styles.statValue}>{analytics?.total_blogs || 0}</div>
          <div className={styles.statMeta} style={{ color: '#6366f1' }}>
            <span>500-3000w SEO Posts</span>
          </div>
        </Link>

        <Link href="/social" className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Social Studio Posts</span>
            <Share2 size={16} color="#0ea5e9" />
          </div>
          <div className={styles.statValue}>{analytics?.total_social_posts || 0}</div>
          <div className={styles.statMeta} style={{ color: '#0ea5e9' }}>
            <span>LinkedIn, IG, FB, X Threads</span>
          </div>
        </Link>

        <Link href="/calendar" className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Scheduled Publishing</span>
            <Calendar size={16} color="#f59e0b" />
          </div>
          <div className={styles.statValue}>{analytics?.total_calendar_scheduled || 0}</div>
          <div className={styles.statMeta} style={{ color: '#f59e0b' }}>
            <span>Content Calendar Ready</span>
          </div>
        </Link>
      </section>

      {/* Filterable Quick Creation Workflows */}
      <section>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Quick Creation Workflows</h2>
          <div className={styles.filterTabs}>
            {(['All', 'Intelligence', 'Creation', 'Publishing'] as WorkflowCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`${styles.filterTab} ${activeCategory === cat ? styles.activeTab : ''}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.workflowsGrid}>
          {filteredWorkflows.map((wf) => {
            const Icon = wf.icon;
            return (
              <Link key={wf.id} href={wf.href} className={styles.workflowCard}>
                <div>
                  <div
                    className={styles.workflowIcon}
                    style={{ background: wf.iconBg, color: wf.iconColor }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 className={styles.workflowTitle}>{wf.title}</h3>
                  <p className={styles.workflowDesc}>{wf.description}</p>
                </div>
                <span className={styles.workflowLink}>
                  <span>{wf.cta}</span>
                  <ArrowRight size={14} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
