import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCheck, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDateTime } from '../../utils/format.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export function AdminNotificationsPage() {
  const [items, setItems] = useState([]);
  const load = () => {
    api.get('/admin/notifications').then((r) => setItems(r.data?.notifications || [])).catch(() => {});
  };
  useEffect(() => {
    document.title = 'Notifications — ShopEZ Administrator';
    load();
  }, []);

  const markAll = async () => {
    await api.patch('/admin/notifications/read-all');
    toast.success('All notifications marked as read.');
    load();
  };

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Notifications</h2>
        <button type="button" onClick={markAll} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-admin-primary text-xs font-bold text-white">
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </button>
      </div>
      <div className="space-y-2.5">
        {items.length === 0 ? (
          <div className="bg-admin-card border border-admin-border rounded-xl p-10 text-center text-xs text-admin-muted">No notifications yet.</div>
        ) : (
          items.map((n) => (
            <Link
              key={n._id}
              to={n.link || '/admin/dashboard'}
              onClick={() => api.patch(`/admin/notifications/${n._id}/read`).catch(() => {})}
              className={`block p-4 rounded-xl border transition ${
                n.isRead ? 'bg-admin-card border-admin-border opacity-75' : 'bg-admin-primary/15 border-admin-primary/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-white">{n.title}</p>
                <StatusBadge label={n.severity} tone={n.severity === 'critical' ? 'red' : n.severity === 'warning' ? 'amber' : n.severity === 'success' ? 'green' : 'blue'} dark />
              </div>
              <p className="text-xs text-slate-300 mt-1">{n.message}</p>
              <p className="text-[10px] text-admin-muted mt-1">{formatDateTime(n.createdAt)}</p>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    document.title = 'Activity Logs — ShopEZ Administrator';
    api.get('/admin/activity-logs').then((r) => setLogs(r.data?.logs || [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-white">Administrator Activity Logs</h2>
      <div className="bg-admin-card border border-admin-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-xs">
            <thead className="bg-admin-secondary text-admin-muted uppercase border-b border-admin-border">
              <tr>
                <th className="text-left px-4 py-3">Timestamp</th>
                <th className="text-left px-3 py-3">Actor</th>
                <th className="text-left px-3 py-3">Action</th>
                <th className="text-left px-3 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border/60">
              {logs.map((l) => (
                <tr key={l._id}>
                  <td className="px-4 py-3 text-admin-muted whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                  <td className="px-3 py-3 font-semibold text-blue-300">{l.actor}</td>
                  <td className="px-3 py-3 font-mono text-slate-300">{l.action}</td>
                  <td className="px-3 py-3 text-slate-200">{l.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const [form, setForm] = useState(null);
  useEffect(() => {
    document.title = 'Store Settings — ShopEZ Administrator';
    api.get('/admin/settings').then((r) => setForm(r.data?.settings || null));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/admin/settings', form);
      toast.success('Store settings saved.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (!form) return <p className="text-xs text-admin-muted">Loading settings...</p>;

  const cls = 'w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white';

  return (
    <form onSubmit={save} className="max-w-3xl bg-admin-card border border-admin-border rounded-2xl p-6 space-y-5">
      <h2 className="text-xl font-bold text-white">Store Settings</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Store Brand</label>
          <input value={form.storeName || ''} onChange={(e) => setForm({ ...form, storeName: e.target.value })} className={cls} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Tagline</label>
          <input value={form.storeTagline || ''} onChange={(e) => setForm({ ...form, storeTagline: e.target.value })} className={cls} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Contact Email</label>
          <input value={form.storeEmail || ''} onChange={(e) => setForm({ ...form, storeEmail: e.target.value })} className={cls} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Phone</label>
          <input value={form.storePhone || ''} onChange={(e) => setForm({ ...form, storePhone: e.target.value })} className={cls} />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-300 mb-1">Store Address</label>
          <input value={form.storeAddress || ''} onChange={(e) => setForm({ ...form, storeAddress: e.target.value })} className={cls} />
        </div>
      </div>
      <h3 className="text-sm font-bold text-white pt-2 border-t border-admin-border">Delivery Settings (IDR)</h3>
      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs text-slate-300 mb-1">Standard Cost</label>
          <input type="number" value={form.deliverySettings?.standardCost ?? 15000} onChange={(e) => setForm({ ...form, deliverySettings: { ...form.deliverySettings, standardCost: Number(e.target.value) } })} className={cls} />
        </div>
        <div>
          <label className="block text-xs text-slate-300 mb-1">Express Cost</label>
          <input type="number" value={form.deliverySettings?.expressCost ?? 35000} onChange={(e) => setForm({ ...form, deliverySettings: { ...form.deliverySettings, expressCost: Number(e.target.value) } })} className={cls} />
        </div>
        <div>
          <label className="block text-xs text-slate-300 mb-1">Free Shipping Threshold</label>
          <input type="number" value={form.deliverySettings?.freeShippingThreshold ?? 500000} onChange={(e) => setForm({ ...form, deliverySettings: { ...form.deliverySettings, freeShippingThreshold: Number(e.target.value) } })} className={cls} />
        </div>
      </div>
      <div className="flex justify-end">
        <button type="submit" className="px-6 py-2.5 rounded-lg bg-admin-primary text-xs font-bold text-white">Save Settings</button>
      </div>
    </form>
  );
}

export function AdminProfilePage() {
  const { admin, setAdmin } = useAuth();
  const [fullName, setFullName] = useState(admin?.fullName || '');
  const [email, setEmail] = useState(admin?.email || '');

  useEffect(() => {
    document.title = 'Administrator Profile — ShopEZ Administrator';
  }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch('/admin/profile', { fullName, email });
      setAdmin((prev) => ({ ...prev, ...data.user }));
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <form onSubmit={save} className="max-w-lg bg-admin-card border border-admin-border rounded-2xl p-6 space-y-4">
      <h2 className="text-xl font-bold text-white">Administrator Profile</h2>
      <p className="text-xs text-admin-muted">Username: <strong className="text-white">{admin?.username}</strong> &bull; Role: Administrator</p>
      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1">Email (optional)</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
      </div>
      <button type="submit" className="px-5 py-2.5 rounded-lg bg-admin-primary text-xs font-bold text-white">Save Profile</button>
    </form>
  );
}

export function AdminChangePasswordPage() {
  const { setAdmin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Change Password — ShopEZ Administrator';
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.patch('/auth/change-password', form);
      toast.success(data.message);
      setAdmin(null);
      navigate('/admin/login', { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="max-w-lg bg-admin-card border border-admin-border rounded-2xl p-6 space-y-4">
      <div className="flex items-center gap-2">
        <KeyRound className="w-5 h-5 text-admin-primary" />
        <h2 className="text-xl font-bold text-white">Change Password</h2>
      </div>
      <p className="text-xs text-admin-muted">Updating your password invalidates all active administrator sessions in MongoDB and requires signing in again.</p>
      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1">Current Password</label>
        <input type="password" required value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1">New Password (min 8 characters)</label>
        <input type="password" required minLength={8} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1">Confirm New Password</label>
        <input type="password" required minLength={8} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="w-full rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-sm text-white" />
      </div>
      <button type="submit" disabled={busy} className="px-6 py-2.5 rounded-lg bg-admin-primary text-xs font-bold text-white disabled:opacity-50">
        {busy ? 'Updating...' : 'Update Password'}
      </button>
    </form>
  );
}
