'use client';

import React, { useEffect, useState } from 'react';
import { Users, Plus, Edit2, Trash2, Shield, UserCheck, X } from 'lucide-react';
import axios from 'axios';
import { useApp } from '@/context/AppContext';
import { User } from '@/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

export default function TeamManagementPage() {
  const { user, showToast } = useApp();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('editor');
  const [orgName, setOrgName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user?.role === 'super_admin' || user?.role === 'admin';

  const getAuthHeaders = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('sevencore_token') : '';
    return { Authorization: `Bearer ${token}` };
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/api/auth/users`, { headers: getAuthHeaders() });
      setUsers(res.data);
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchUsers();
    } else {
      setLoading(false);
    }
  }, [isAdmin]);

  const openCreateModal = () => {
    setEditingUser(null);
    setFullName('');
    setEmail('');
    setPassword('');
    setRole('editor');
    setOrgName('');
    setModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setFullName(u.full_name || '');
    setEmail(u.email);
    setPassword('');
    setRole(u.role || 'editor');
    setOrgName('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingUser) {
        await axios.put(
          `${API_BASE}/api/auth/users/${editingUser.id}`,
          {
            full_name: fullName,
            email,
            role,
            ...(password.trim() ? { password: password.trim() } : {}),
          },
          { headers: getAuthHeaders() }
        );
        showToast('User updated successfully', 'success');
      } else {
        await axios.post(
          `${API_BASE}/api/auth/users`,
          {
            full_name: fullName,
            email,
            password,
            role,
            organization_name: orgName || undefined,
          },
          { headers: getAuthHeaders() }
        );
        showToast('User created successfully', 'success');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to save user', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (u: User) => {
    if (!confirm(`Delete ${u.full_name} (${u.email}) and all their workspace data?`)) return;
    try {
      await axios.delete(`${API_BASE}/api/auth/users/${u.id}`, { headers: getAuthHeaders() });
      showToast('User and workspace data deleted', 'success');
      fetchUsers();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to delete user', 'error');
    }
  };

  if (!isAdmin) {
    return (
      <div style={{ padding: 40, textAlign: 'center', background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0' }}>
        <Shield size={32} color="#e11d48" style={{ marginBottom: 12 }} />
        <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Admin Access Required</h2>
        <p style={{ color: '#64748b', marginTop: 6 }}>Only Super Admins can manage team members and permissions.</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Users size={22} color="#e11d48" />
            <span>User & Team Management</span>
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.88rem', marginTop: 4 }}>
            Create accounts, assign roles (Admin / User), update credentials, or delete user workspaces.
          </p>
        </div>

        <button onClick={openCreateModal} className="btn-primary" style={{ background: '#18181b', borderColor: '#18181b' }}>
          <Plus size={16} />
          <span>Add New User</span>
        </button>
      </div>

      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>Loading users...</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Name</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Email</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569' }}>Role</th>
                <th style={{ padding: '12px 16px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: '#0f172a' }}>{u.full_name}</td>
                  <td style={{ padding: '12px 16px', color: '#475569' }}>{u.email}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: 9999,
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        background: u.role === 'super_admin' || u.role === 'admin' ? '#fff1f2' : '#f1f5f9',
                        color: u.role === 'super_admin' || u.role === 'admin' ? '#e11d48' : '#475569',
                      }}
                    >
                      {u.role === 'super_admin' ? 'Admin' : 'User'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 8 }}>
                      <button
                        onClick={() => openEditModal(u)}
                        className="btn-secondary"
                        style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                      >
                        <Edit2 size={13} />
                        <span>Edit</span>
                      </button>
                      {u.id !== user?.id && (
                        <button
                          onClick={() => handleDelete(u)}
                          className="btn-secondary"
                          style={{ padding: '5px 10px', fontSize: '0.78rem', color: '#ef4444', borderColor: '#fecaca' }}
                        >
                          <Trash2 size={13} />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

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
          <div style={{ width: '100%', maxWidth: 440, background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 20px 40px rgba(0,0,0,0.18)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {editingUser ? 'Edit User' : 'Create New User'}
              </h2>
              <button onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} color="#64748b" />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Full Name</label>
                <input required type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} style={{ width: '100%' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Email Address</label>
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>
                  {editingUser ? 'New Password (leave blank to keep current)' : 'Password'}
                </label>
                <input
                  required={!editingUser}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Role / Permission</label>
                <select value={role} onChange={(e) => setRole(e.target.value)} style={{ width: '100%' }}>
                  <option value="editor">User (Isolated Workspace)</option>
                  <option value="super_admin">Admin (Full Access)</option>
                </select>
              </div>

              {!editingUser && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Workspace Name (Optional)</label>
                  <input type="text" value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="e.g. Kanan Workspace" style={{ width: '100%' }} />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary" style={{ background: '#18181b', borderColor: '#18181b' }}>
                  <UserCheck size={15} />
                  <span>{submitting ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
