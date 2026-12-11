'use client';

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Users, Plus, Edit2, Trash2, History, X, Check, Upload } from 'lucide-react';
import { useApp } from '@/context/AppContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

export interface SocialClient {
  id: string;
  name: string;
  industry: string;
  website: string;
  geography: string;
  tone: string;
  restrictions: string;
  posting_windows: string;
  notes: string;
}

export interface SocialClientPost {
  id: string;
  client_id: string;
  platform: string;
  topic: string;
  content: string;
  chat_history: string;
  created_at: string;
}

interface SocialClientBarProps {
  activeClient: SocialClient | null;
  onSelectClient: (client: SocialClient | null) => void;
  onLoadPost?: (post: SocialClientPost) => void;
  refreshTrigger?: number;
  initialClientId?: string | null;
}

export const SocialClientBar: React.FC<SocialClientBarProps> = ({
  activeClient,
  onSelectClient,
  onLoadPost,
  refreshTrigger = 0,
  initialClientId = null,
}) => {
  const { showToast } = useApp();
  const [clients, setClients] = useState<SocialClient[]>([]);
  const [posts, setPosts] = useState<SocialClientPost[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);
  const [editing, setEditing] = useState<SocialClient | null>(null);

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [website, setWebsite] = useState('');
  const [geography, setGeography] = useState('');
  const [tone, setTone] = useState('');
  const [restrictions, setRestrictions] = useState('');
  const [postingWindows, setPostingWindows] = useState('');
  const [notes, setNotes] = useState('');
  const [uploadingBrief, setUploadingBrief] = useState(false);

  const handleBriefUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBrief(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await axios.post(`${API_BASE}/api/social-clients/extract-brief`, formData, {
        headers: { ...headers(), 'Content-Type': 'multipart/form-data' },
      });
      const extracted = res.data?.extracted_text || `[Uploaded: ${file.name}]`;
      setNotes((prev) => (prev ? `${prev}\n\n--- ${file.name} ---\n${extracted}` : `--- ${file.name} ---\n${extracted}`));
      showToast(`Uploaded & extracted "${file.name}"`, 'success');
    } catch {
      showToast('Failed to upload client brief file', 'error');
    } finally {
      setUploadingBrief(false);
      e.target.value = '';
    }
  };

  const headers = () => ({
    Authorization: `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('sevencore_token') : ''}`,
  });

  const fetchClients = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/social-clients`, { headers: headers() });
      const list: SocialClient[] = res.data || [];
      setClients(list);
      if (initialClientId) {
        const matched = list.find((c) => c.id === initialClientId);
        if (matched) {
          onSelectClient(matched);
          return;
        }
      }
      if (!activeClient && list.length > 0) {
        onSelectClient(list[0]);
      }
    } catch {}
  };

  useEffect(() => {
    if (initialClientId && clients.length > 0) {
      const matched = clients.find((c) => c.id === initialClientId);
      if (matched && matched.id !== activeClient?.id) {
        onSelectClient(matched);
      }
    }
  }, [initialClientId, clients]);

  const fetchPosts = async (clientId: string) => {
    try {
      const res = await axios.get(`${API_BASE}/api/social-clients/${clientId}/posts`, { headers: headers() });
      setPosts(res.data);
    } catch {
      setPosts([]);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  useEffect(() => {
    if (activeClient?.id) {
      fetchPosts(activeClient.id);
    } else {
      setPosts([]);
    }
  }, [activeClient?.id, refreshTrigger]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setIndustry('');
    setWebsite('');
    setGeography('');
    setTone('');
    setRestrictions('');
    setPostingWindows('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (c: SocialClient) => {
    setEditing(c);
    setName(c.name);
    setIndustry(c.industry);
    setWebsite(c.website);
    setGeography(c.geography);
    setTone(c.tone);
    setRestrictions(c.restrictions);
    setPostingWindows(c.posting_windows);
    setNotes(c.notes);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      industry,
      website,
      geography,
      tone,
      restrictions,
      posting_windows: postingWindows,
      notes,
    };
    try {
      if (editing) {
        const res = await axios.put(`${API_BASE}/api/social-clients/${editing.id}`, payload, { headers: headers() });
        onSelectClient(res.data);
        showToast('Social client updated', 'success');
      } else {
        const res = await axios.post(`${API_BASE}/api/social-clients`, payload, { headers: headers() });
        onSelectClient(res.data);
        showToast('Social client created', 'success');
      }
      setModalOpen(false);
      fetchClients();
    } catch {
      showToast('Failed to save social client', 'error');
    }
  };

  const handleDelete = async (c: SocialClient) => {
    if (!confirm(`Delete client "${c.name}" and all their saved social posts?`)) return;
    try {
      await axios.delete(`${API_BASE}/api/social-clients/${c.id}`, { headers: headers() });
      showToast('Client deleted', 'success');
      if (activeClient?.id === c.id) onSelectClient(null);
      fetchClients();
    } catch {
      showToast('Failed to delete client', 'error');
    }
  };

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        padding: '12px 16px',
        marginBottom: 18,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Users size={17} color="#e11d48" />
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Social Client:</span>
        <select
          value={activeClient?.id || ''}
          onChange={(e) => {
            const found = clients.find((c) => c.id === e.target.value) || null;
            onSelectClient(found);
          }}
          style={{ minWidth: 220, padding: '6px 10px', fontSize: '0.84rem' }}
        >
          {clients.length === 0 ? (
            <option value="">No Social Clients Yet</option>
          ) : (
            clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.industry ? `(${c.industry})` : ''}
              </option>
            ))
          )}
        </select>

        {activeClient?.posting_windows && (
          <span style={{ fontSize: '0.75rem', background: '#fff1f2', color: '#be123c', padding: '3px 9px', borderRadius: 9999, fontWeight: 600 }}>
            Windows: {activeClient.posting_windows}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative', flexWrap: 'wrap' }}>
        {activeClient && (
          <>
            <button
              type="button"
              onClick={() => setBriefOpen((p) => !p)}
              className="btn-secondary"
              style={{ padding: '6px 10px', fontSize: '0.78rem', background: briefOpen ? '#fff1f2' : undefined, color: briefOpen ? '#e11d48' : undefined }}
            >
              <span>{briefOpen ? 'Hide Brief' : 'View Brief'}</span>
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen((p) => !p)}
              className="btn-secondary"
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
            >
              <History size={14} />
              <span>Client History ({posts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => openEdit(activeClient)}
              className="btn-secondary"
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
            >
              <Edit2 size={13} />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => handleDelete(activeClient)}
              className="btn-secondary"
              style={{ padding: '6px 10px', fontSize: '0.78rem', color: '#ef4444' }}
            >
              <Trash2 size={13} />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={openCreate}
          className="btn-primary"
          style={{ padding: '6px 12px', fontSize: '0.78rem', background: '#18181b', borderColor: '#18181b' }}
        >
          <Plus size={14} />
          <span>New Client</span>
        </button>

        {historyOpen && (
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: '115%',
              width: 340,
              maxHeight: 340,
              overflowY: 'auto',
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              boxShadow: '0 12px 28px rgba(0,0,0,0.12)',
              zIndex: 60,
              padding: 10,
            }}
          >
            <div style={{ fontSize: '0.78rem', fontWeight: 700, padding: '4px 6px 8px', borderBottom: '1px solid #f1f5f9' }}>
              Saved Posts for {activeClient?.name}
            </div>
            {posts.length === 0 ? (
              <div style={{ padding: 16, textAlign: 'center', fontSize: '0.8rem', color: '#64748b' }}>
                No saved posts for this client yet.
              </div>
            ) : (
              posts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onLoadPost?.(p);
                    setHistoryOpen(false);
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0f172a' }}>{p.topic}</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{p.platform}</div>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {briefOpen && activeClient && (
        <div
          style={{
            width: '100%',
            marginTop: 4,
            padding: '12px 14px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            fontSize: '0.8rem',
            color: '#334155',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 10,
          }}
        >
          <div><strong>Website:</strong> {activeClient.website || '—'}</div>
          <div><strong>Geography:</strong> {activeClient.geography || '—'}</div>
          <div><strong>Tone:</strong> {activeClient.tone || '—'}</div>
          <div><strong>Restrictions:</strong> {activeClient.restrictions || '—'}</div>
          <div style={{ gridColumn: '1 / -1', whiteSpace: 'pre-wrap' }}>
            <strong>Brief &amp; Uploaded Docs:</strong> {activeClient.notes || '—'}
          </div>
        </div>
      )}

      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
            padding: 16,
          }}
        >
          <div style={{ width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: 16, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{editing ? 'Edit Social Client' : 'Create Social Client'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} color="#64748b" />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input required placeholder="Client Name * (e.g. BrowseLoan)" value={name} onChange={(e) => setName(e.target.value)} />
              <input placeholder="Industry (e.g. Financial Services)" value={industry} onChange={(e) => setIndustry(e.target.value)} />
              <input placeholder="Website URL (e.g. https://broseloan.in)" value={website} onChange={(e) => setWebsite(e.target.value)} />
              <input placeholder="Geography (e.g. Ahmedabad & Gujarat only)" value={geography} onChange={(e) => setGeography(e.target.value)} />
              <input placeholder="Tone (e.g. Trustworthy, Practical, Educational)" value={tone} onChange={(e) => setTone(e.target.value)} />
              <input placeholder="Default Posting Windows (e.g. 12:30 PM IST, 6:30 PM IST)" value={postingWindows} onChange={(e) => setPostingWindows(e.target.value)} />
              <textarea rows={2} placeholder="Restrictions & Banned Hooks" value={restrictions} onChange={(e) => setRestrictions(e.target.value)} />
              <textarea rows={3} placeholder="Platform / Collab Notes (e.g. 7HealthPro collab, #005043 palette)" value={notes} onChange={(e) => setNotes(e.target.value)} />

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1px dashed #cbd5e1',
                  background: '#f8fafc',
                  color: '#475569',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: uploadingBrief ? 'wait' : 'pointer',
                }}
              >
                <Upload size={15} color="#e11d48" />
                <span>
                  {uploadingBrief
                    ? 'Uploading & extracting...'
                    : 'Upload Client Brief (PDF, PPT, Excel, Word, Image)'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.ppt,.pptx,.xls,.xlsx,.csv,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp"
                  onChange={handleBriefUpload}
                  style={{ display: 'none' }}
                />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary" style={{ background: '#18181b', borderColor: '#18181b' }}>
                  <Check size={15} />
                  <span>{editing ? 'Save Changes' : 'Create Client'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
