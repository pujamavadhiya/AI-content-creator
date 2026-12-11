'use client';

import React, { useMemo } from 'react';
import { ShieldCheck, AlertTriangle, Sparkles, BookOpen } from 'lucide-react';

const AI_CLICHES = [
  'delve into',
  'tapestry',
  'in conclusion',
  'moreover',
  'furthermore',
  'game-changer',
  'unlock the power',
  'it is important to note',
  "in today's fast-paced world",
  'testament to',
  'landscape of',
  'navigate the complexities',
  'revolutionize',
  'seamless',
  'leverage',
];

interface ContentQualityMeterProps {
  text: string;
}

export const ContentQualityMeter: React.FC<ContentQualityMeterProps> = ({ text }) => {
  const metrics = useMemo(() => {
    const clean = text.trim();
    if (!clean) {
      return {
        words: 0,
        readTime: 0,
        foundCliches: [] as string[],
        aiRisk: 0,
        burstiness: 'N/A',
      };
    }

    const words = clean.split(/\s+/).length;
    const readTime = Math.max(1, Math.ceil(words / 200));
    const lower = clean.toLowerCase();
    const foundCliches = AI_CLICHES.filter((phrase) => lower.includes(phrase));

    const sentences = clean
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    let burstiness = 'Good';
    if (sentences.length >= 3) {
      const lengths = sentences.map((s) => s.split(/\s+/).length);
      const minLen = Math.min(...lengths);
      const maxLen = Math.max(...lengths);
      burstiness = maxLen - minLen >= 8 ? 'High (Natural)' : 'Low (Uniform)';
    }

    const aiRisk = Math.min(100, foundCliches.length * 14 + (burstiness === 'Low (Uniform)' ? 20 : 5));

    return { words, readTime, foundCliches, aiRisk, burstiness };
  }, [text]);

  if (!text.trim()) return null;

  const isLowRisk = metrics.aiRisk < 25;

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        padding: '16px 20px',
        marginTop: 16,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {isLowRisk ? (
            <ShieldCheck size={18} color="#10b981" />
          ) : (
            <AlertTriangle size={18} color="#f59e0b" />
          )}
          <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>
            Live AI-Pattern & Readability Check
          </span>
        </div>

        <span
          style={{
            fontSize: '0.76rem',
            fontWeight: 700,
            padding: '4px 10px',
            borderRadius: 9999,
            background: isLowRisk ? '#ecfdf5' : '#fffbeb',
            color: isLowRisk ? '#065f46' : '#92400e',
          }}
        >
          AI-Pattern Risk: {metrics.aiRisk}% ({isLowRisk ? 'Human-Like' : 'Needs Paraphrasing'})
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 12,
          marginTop: 14,
        }}
      >
        <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 8 }}>
          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>WORD COUNT</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>{metrics.words} words</div>
        </div>
        <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 8 }}>
          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>READ TIME</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>{metrics.readTime} min</div>
        </div>
        <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 8 }}>
          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>SENTENCE VARIETY</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>{metrics.burstiness}</div>
        </div>
      </div>

      {metrics.foundCliches.length > 0 && (
        <div style={{ marginTop: 12, fontSize: '0.8rem', color: '#92400e', background: '#fffbeb', padding: '8px 12px', borderRadius: 8 }}>
          <strong>Detected AI Clichés ({metrics.foundCliches.length}):</strong>{' '}
          {metrics.foundCliches.join(', ')} — consider rephrasing these for lower AI detection.
        </div>
      )}
    </div>
  );
};
