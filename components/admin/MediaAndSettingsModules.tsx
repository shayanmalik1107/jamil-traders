'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Upload,
  Search,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  X,
  Check,
  Download,
  RefreshCw,
  Shield,
  Plus,
  Database,
  Globe,
} from 'lucide-react';
import { MediaAssetItem } from '@/app/api/cms/media/route';
import { CmsDatabase, SiteSettings } from '@/lib/cms-types';

/**
 * 1. MEDIA ASSET LIBRARY MODULE
 */
export function MediaLibraryModule({
  notify,
}: {
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [totalBytes, setTotalBytes] = useState(0);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'image' | 'video' | 'uploads' | 'used' | 'unused'>('all');
  const [previewItem, setPreviewItem] = useState<MediaAssetItem | null>(null);

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/cms/media');
      const data = await res.json();
      if (data.assets) {
        setAssets(data.assets);
        setTotalBytes(data.totalSizeBytes || 0);
      }
    } catch {
      notify('Failed scanning media directory', true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    let count = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        const fd = new FormData();
        fd.append('file', files[i]);
        const res = await fetch('/api/cms/media', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Upload failed');
        }
        count++;
      }
      await fetchMedia();
      notify(`Uploaded ${count} media asset${count > 1 ? 's' : ''} to /public/uploads`);
    } catch (err: any) {
      notify(err.message || 'Upload failed', true);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (item: MediaAssetItem) => {
    if (!window.confirm(`Permanently delete uploaded file "${item.name}"?`)) return;
    try {
      const res = await fetch('/api/cms/media', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: item.url }),
      });
      if (!res.ok) throw new Error('Delete failed');
      await fetchMedia();
      setPreviewItem(null);
      notify(`Deleted ${item.name}`);
    } catch (e: any) {
      notify(e.message || 'Delete failed', true);
    }
  };

  const filtered = useMemo(() => {
    return assets.filter((a) => {
      if (filter === 'image' && a.type !== 'image' && a.type !== 'vector') return false;
      if (filter === 'video' && a.type !== 'video') return false;
      if (filter === 'uploads' && a.folder !== 'uploads') return false;
      if (filter === 'used' && a.usedIn.length === 0) return false;
      if (filter === 'unused' && a.usedIn.length > 0) return false;
      if (search) {
        const s = search.toLowerCase();
        return (
          a.name.toLowerCase().includes(s) ||
          a.url.toLowerCase().includes(s) ||
          a.usedIn.some((u) => u.toLowerCase().includes(s))
        );
      }
      return true;
    });
  }, [assets, filter, search]);

  return (
    <div>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Media Asset Library</h1>
          <p className="adm-page-subtitle">
            Browse all product photos, project galleries, hero banners, logos, and videos in /public with usage cross-referencing.
          </p>
        </div>

        <div className="adm-header-actions">
          <button type="button" className="adm-btn adm-btn-secondary" onClick={fetchMedia}>
            <RefreshCw size={14} /> Rescan /public
          </button>
          <label className="adm-btn adm-btn-brand" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
            <Upload size={14} />
            <span>{uploading ? 'Uploading...' : 'Upload Media Files'}</span>
            <input
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleUpload}
              style={{ display: 'none' }}
              disabled={uploading}
            />
          </label>
        </div>
      </div>

      {/* Media Stats */}
      <div className="adm-kpi-grid">
        <div className="adm-kpi-card">
          <span className="adm-kpi-label">Total Indexed Files</span>
          <div className="adm-kpi-value">{assets.length}</div>
          <div className="adm-kpi-foot"><span>Images, Vectors &amp; MP4/MOV Videos</span></div>
        </div>
        <div className="adm-kpi-card">
          <span className="adm-kpi-label">Total Media Footprint</span>
          <div className="adm-kpi-value">{(totalBytes / 1024 / 1024).toFixed(1)} MB</div>
          <div className="adm-kpi-foot"><span>Served directly from /public</span></div>
        </div>
        <div className="adm-kpi-card">
          <span className="adm-kpi-label">Actively Linked in CMS</span>
          <div className="adm-kpi-value">{assets.filter((a) => a.usedIn.length > 0).length}</div>
          <div className="adm-kpi-foot"><span className="adm-badge adm-badge-green">Referenced in Live Pages</span></div>
        </div>
        <div className="adm-kpi-card">
          <span className="adm-kpi-label">Admin Uploads (/uploads)</span>
          <div className="adm-kpi-value">{assets.filter((a) => a.folder === 'uploads').length}</div>
          <div className="adm-kpi-foot"><span>Custom uploaded assets</span></div>
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-toolbar-left">
            <div className="adm-search-box">
              <Search size={14} className="adm-search-icon" />
              <input
                type="text"
                className="adm-input"
                placeholder="Search filename or linked product/project..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="adm-tabs">
              {(['all', 'image', 'video', 'uploads', 'used', 'unused'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`adm-tab-btn ${filter === f ? 'active' : ''}`}
                  onClick={() => setFilter(f)}
                >
                  {f.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="adm-toolbar-right">
            <span style={{ fontSize: 12, color: '#64748b' }}>Showing {filtered.length} files</span>
          </div>
        </div>

        <div className="adm-card-body">
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading media catalogue...</div>
          ) : (
            <div className="adm-media-grid">
              {filtered.map((item) => (
                <div key={item.url} className="adm-media-card">
                  <div
                    className="adm-media-preview"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setPreviewItem(item)}
                  >
                    {item.type === 'video' ? (
                      <video src={item.url} muted preload="metadata" />
                    ) : (
                      <img src={item.url} alt={item.name} loading="lazy" />
                    )}
                    {item.usedIn.length > 0 && (
                      <span
                        className="adm-badge adm-badge-dark"
                        style={{ position: 'absolute', top: 6, left: 6, fontSize: 10 }}
                      >
                        In Use ({item.usedIn.length})
                      </span>
                    )}
                  </div>
                  <div className="adm-media-meta">
                    <div className="adm-media-name" title={item.url}>{item.name}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b' }}>
                      <span>{item.type.toUpperCase()}</span>
                      <span className="adm-tabular">{(item.sizeBytes / 1024).toFixed(0)} KB</span>
                    </div>
                    <div style={{ display: 'flex', gap: 5, marginTop: 4 }}>
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary adm-btn-xs"
                        style={{ flex: 1 }}
                        onClick={() => {
                          navigator.clipboard.writeText(item.url);
                          notify(`Copied path: ${item.url}`);
                        }}
                      >
                        <Copy size={11} /> Copy Path
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary adm-btn-xs"
                        onClick={() => setPreviewItem(item)}
                      >
                        <Eye size={11} />
                      </button>
                      {item.deletable && (
                        <button
                          type="button"
                          className="adm-btn adm-btn-danger adm-btn-xs"
                          onClick={() => handleDelete(item)}
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* PREVIEW MODAL */}
      {previewItem && (
        <div className="adm-modal-overlay" onClick={() => setPreviewItem(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h3 className="adm-modal-title">{previewItem.name}</h3>
              <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" onClick={() => setPreviewItem(null)}>
                <X size={15} />
              </button>
            </div>
            <div className="adm-modal-body">
              <div
                style={{
                  backgroundColor: '#0f172a',
                  borderRadius: 6,
                  padding: 16,
                  display: 'flex',
                  justifyContent: 'center',
                  maxHeight: 420,
                  marginBottom: 16,
                }}
              >
                {previewItem.type === 'video' ? (
                  <video src={previewItem.url} controls style={{ maxHeight: 380, maxWidth: '100%' }} />
                ) : (
                  <img src={previewItem.url} alt={previewItem.name} style={{ maxHeight: 380, maxWidth: '100%', objectFit: 'contain' }} />
                )}
              </div>

              <div className="adm-form-grid-3" style={{ marginBottom: 14 }}>
                <div>
                  <span className="adm-label">Public URL Path</span>
                  <div><code>{previewItem.url}</code></div>
                </div>
                <div>
                  <span className="adm-label">File Size</span>
                  <div className="adm-tabular">{(previewItem.sizeBytes / 1024).toFixed(1)} KB</div>
                </div>
                <div>
                  <span className="adm-label">Folder</span>
                  <div>/{previewItem.folder === 'root' ? 'public' : `public/${previewItem.folder}`}</div>
                </div>
              </div>

              <div>
                <span className="adm-label">Referenced In ({previewItem.usedIn.length})</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  {previewItem.usedIn.length === 0 ? (
                    <span style={{ color: '#64748b', fontSize: 12.5 }}>Not currently linked in CMS records</span>
                  ) : (
                    previewItem.usedIn.map((u) => (
                      <span key={u} className="adm-badge adm-badge-blue">{u}</span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 2. SETTINGS, NAVIGATION, SEO, SECURITY, BACKUP & AUDIT LOG MODULE
 */
export function SettingsAndSystemModule({
  db,
  currentUser,
  initialSubTab,
  onSaveSection,
  onMutate,
  onReloadDb,
  notify,
}: {
  db: CmsDatabase;
  currentUser: { name: string; email: string; role: string };
  initialSubTab?: 'firebase' | 'brand' | 'nav' | 'seo' | 'security' | 'backup' | 'audit';
  onSaveSection: (section: keyof CmsDatabase, data: any, summary: string) => Promise<void>;
  onMutate: (payload: any) => Promise<any>;
  onReloadDb: () => Promise<void>;
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [tab, setTab] = useState<'firebase' | 'brand' | 'nav' | 'seo' | 'security' | 'backup' | 'audit'>(
    initialSubTab || 'firebase'
  );
  const [settings, setSettings] = useState<SiteSettings>(db.settings);
  const [saving, setSaving] = useState(false);

  // Firebase Cloud Connection state
  const [fbInfo, setFbInfo] = useState<{
    mode: 'firebase' | 'local_disk';
    connected: boolean;
    projectId: string | null;
    databaseURL?: string | null;
    measurementId?: string | null;
  } | null>(null);
  const [syncingFb, setSyncingFb] = useState(false);
  const [pingResult, setPingResult] = useState<string | null>(null);

  const loadFirebaseInfo = async () => {
    try {
      const res = await fetch('/api/cms/firebase', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) setFbInfo(data);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (initialSubTab) setTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    loadFirebaseInfo();
  }, []);

  const handleForceSyncFirebase = async () => {
    setSyncingFb(true);
    setPingResult(null);
    try {
      const res = await fetch('/api/cms/firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'force_sync' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed syncing to Firebase');
      }
      await loadFirebaseInfo();
      await onReloadDb();
      notify(`Synchronized full CMS database to ${data.databaseURL}!`);
    } catch (err: any) {
      notify(err.message || 'Firebase sync failed', true);
    } finally {
      setSyncingFb(false);
    }
  };

  const handleTestPing = async () => {
    setPingResult('Pinging Firebase Realtime Database...');
    try {
      const res = await fetch('/api/cms/firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test_connection' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Ping failed');
      setPingResult(`Verified Live Read/Write to "${data.projectId}" in ${data.latencyMs}ms`);
      notify(`Firebase Realtime DB healthy (${data.latencyMs}ms)`);
    } catch (err: any) {
      setPingResult(`Error: ${err.message}`);
      notify(err.message || 'Firebase ping failed', true);
    }
  };

  const [pwdForm, setPwdForm] = useState({
    name: currentUser.name,
    currentPassword: '',
    newPassword: '',
  });
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await onSaveSection('settings', settings, `Updated global site configuration (${tab})`);
      notify('Global site settings saved and live!');
    } catch (e: any) {
      notify(e.message || 'Save failed', true);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/cms/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change_password',
          ...pwdForm,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed updating password');
      setPwdForm({ ...pwdForm, currentPassword: '', newPassword: '' });
      notify('Admin credentials updated!');
    } catch (err: any) {
      notify(err.message || 'Failed updating credentials', true);
    } finally {
      setSaving(false);
    }
  };

  const handleExportJsonBackup = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `jameel-traders-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    notify('Downloaded full CMS JSON backup');
  };

  const handleImportJsonBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await onMutate({ action: 'import_db', db: parsed });
      await onReloadDb();
      notify('Imported CMS backup successfully!');
    } catch (err: any) {
      notify(err.message || 'Invalid JSON backup file', true);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Global Site Settings, Navigation, Security &amp; Audit</h1>
          <p className="adm-page-subtitle">
            Configure contact details, WhatsApp integration, 2-tier header menus, SEO metadata, admin access, and backups.
          </p>
        </div>

        {(tab === 'brand' || tab === 'nav' || tab === 'seo') && (
          <div className="adm-header-actions">
            <button type="button" className="adm-btn adm-btn-brand" onClick={handleSaveSettings} disabled={saving}>
              <Check size={14} /> {saving ? 'Saving...' : 'Save Global Settings'}
            </button>
          </div>
        )}
      </div>

      <div style={{ marginBottom: 18 }}>
        <div className="adm-tabs">
          <button type="button" className={`adm-tab-btn ${tab === 'firebase' ? 'active' : ''}`} onClick={() => setTab('firebase')}>
            <Database size={13} /> Firebase &amp; Live Domain
          </button>
          <button type="button" className={`adm-tab-btn ${tab === 'brand' ? 'active' : ''}`} onClick={() => setTab('brand')}>
            Contact, Showroom &amp; WhatsApp
          </button>
          <button type="button" className={`adm-tab-btn ${tab === 'nav' ? 'active' : ''}`} onClick={() => setTab('nav')}>
            Header Navigation &amp; Footer
          </button>
          <button type="button" className={`adm-tab-btn ${tab === 'seo' ? 'active' : ''}`} onClick={() => setTab('seo')}>
            SEO &amp; Telemetry
          </button>
          <button type="button" className={`adm-tab-btn ${tab === 'security' ? 'active' : ''}`} onClick={() => setTab('security')}>
            Admin Security
          </button>
          <button type="button" className={`adm-tab-btn ${tab === 'backup' ? 'active' : ''}`} onClick={() => setTab('backup')}>
            Backup &amp; Reset
          </button>
          <button type="button" className={`adm-tab-btn ${tab === 'audit' ? 'active' : ''}`} onClick={() => setTab('audit')}>
            Audit Log ({db.auditLogs.length})
          </button>
        </div>
      </div>

      {tab === 'firebase' && (
        <div className="adm-grid-2">
          <div className="adm-card">
            <div className="adm-card-header">
              <div>
                <h3 className="adm-card-title">
                  <Database size={16} /> Firebase Realtime Database &amp; Analytics Status
                </h3>
                <p className="adm-card-sub">
                  Connected 24/7 to your live Firebase project for CMS content, CRM leads, cloud uploads, and telemetry
                </p>
              </div>
              <span className="adm-badge adm-badge-green">
                CONNECTED: {fbInfo?.projectId || 'jamil-traders'}
              </span>
            </div>

            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  padding: '14px 16px',
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  borderRadius: 6,
                  color: '#065f46',
                  fontSize: 12.5,
                  lineHeight: 1.7,
                }}
              >
                <div><strong>Firebase Project ID:</strong> <code>{fbInfo?.projectId || 'jamil-traders'}</code></div>
                <div><strong>Realtime Database URL:</strong> <code>{fbInfo?.databaseURL || 'https://jamil-traders-default-rtdb.firebaseio.com'}</code></div>
                <div><strong>Google Analytics Stream:</strong> <code>{fbInfo?.measurementId || 'G-KP0F7YFHLT'}</code></div>
                <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button type="button" className="adm-btn adm-btn-success adm-btn-sm" onClick={handleTestPing}>
                    Test Live Realtime DB Ping
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn-primary adm-btn-sm"
                    disabled={syncingFb}
                    onClick={handleForceSyncFirebase}
                  >
                    <RefreshCw size={12} /> {syncingFb ? 'Syncing...' : 'Force Sync CMS to Firebase'}
                  </button>
                </div>
                {pingResult && (
                  <div style={{ marginTop: 8, fontWeight: 700 }}>{pingResult}</div>
                )}
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  fontSize: 12.5,
                  color: '#334155',
                  lineHeight: 1.65,
                }}
              >
                <strong style={{ color: '#0f172a', display: 'block', marginBottom: 4 }}>
                  What is Stored Live in Your Firebase Realtime Database:
                </strong>
                • <code>/jamil_traders_cms</code> — All 17+ products, 12+ projects, hero slides, certificates, client logos, settings, inquiries, BOQ quotes, and real-time visitor analytics.<br />
                • <code>/jamil_traders_media</code> — Cloud images &amp; files uploaded inside the Media Library.<br />
                • <strong>Google Analytics (<code>G-KP0F7YFHLT</code>)</strong> — Also receives client browser events automatically.
              </div>
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-header">
              <div>
                <h3 className="adm-card-title">
                  <Globe size={16} /> Next Steps — Publish to Live jamiltraders.com
                </h3>
                <p className="adm-card-sub">
                  Push to GitHub/Vercel and point your jamiltraders.com domain to Vercel
                </p>
              </div>
            </div>

            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 12.5, color: '#334155' }}>
              <div style={{ padding: '12px 14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6 }}>
                <strong style={{ color: '#0f172a', display: 'block', marginBottom: 6 }}>
                  1. Deploy Code to Vercel (Auto-Deploy via GitHub)
                </strong>
                Your Firebase Realtime Database config is already built in — no extra Vercel keys are required to connect! Push this update to your GitHub repo (<code>shayanmalik1107/jamil-traders</code>) so Vercel deploys the new CMS &amp; telemetry routes.
              </div>

              <div style={{ padding: '12px 14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6 }}>
                <strong style={{ color: '#0f172a', display: 'block', marginBottom: 6 }}>
                  2. Point jamiltraders.com DNS to Vercel
                </strong>
                Right now <code>jamil-traders.vercel.app</code> serves your Next.js site on Vercel, while <code>jamiltraders.com</code> points to an Nginx placeholder. To activate <code>https://jamiltraders.com</code> and <code>https://jamiltraders.com/admin</code>:
                <ol style={{ margin: '8px 0 0 18px', padding: 0, lineHeight: 1.7 }}>
                  <li>Open <strong>Vercel Dashboard → jamil-traders → Settings → Domains</strong> and add <code>jamiltraders.com</code> and <code>www.jamiltraders.com</code>.</li>
                  <li>In your domain registrar DNS settings for <code>jamiltraders.com</code>, set:<br />
                    • Type <strong>A</strong> | Name <code>@</code> | Value <code>76.76.21.21</code><br />
                    • Type <strong>CNAME</strong> | Name <code>www</code> | Value <code>cname.vercel-dns.com</code>
                  </li>
                </ol>
              </div>

              <div style={{ padding: '10px 14px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 6, color: '#1e3a8a', fontWeight: 500 }}>
                Tip: Because your Firebase Realtime Database was created in <strong>Test Mode</strong>, remember to extend the expiration date in Firebase Console → Realtime Database → Rules before the 30-day test window expires.
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'brand' && (
        <div className="adm-grid-2">
          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">Brand Identity &amp; Showroom Contact</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label">Brand Name</label>
                  <input type="text" className="adm-input" value={settings.brandName} onChange={(e) => setSettings({ ...settings, brandName: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Tagline</label>
                  <input type="text" className="adm-input" value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label">Showroom Physical Address</label>
                <textarea className="adm-textarea" rows={2} value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} />
              </div>

              <div className="adm-field">
                <label className="adm-label">Google Maps Pin URL</label>
                <input type="text" className="adm-input" value={settings.googleMapsUrl} onChange={(e) => setSettings({ ...settings, googleMapsUrl: e.target.value })} />
              </div>

              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label">Public Email</label>
                  <input type="email" className="adm-input" value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Lead Notification Email</label>
                  <input type="email" className="adm-input" value={settings.notificationEmail} onChange={(e) => setSettings({ ...settings, notificationEmail: e.target.value })} />
                </div>
              </div>
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">WhatsApp Quick-Chat &amp; Social Profiles</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label">Display Phone Number</label>
                  <input type="text" className="adm-input" value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">WhatsApp International Digits</label>
                  <input type="text" className="adm-input" placeholder="923334207691" value={settings.whatsappNumber} onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })} />
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label">Default Pre-Filled WhatsApp Greeting</label>
                <textarea className="adm-textarea" rows={2} value={settings.whatsappDefaultMessage} onChange={(e) => setSettings({ ...settings, whatsappDefaultMessage: e.target.value })} />
              </div>

              <label
                className="adm-switch"
                onClick={() => setSettings({ ...settings, showFloatingWhatsapp: !settings.showFloatingWhatsapp })}
              >
                <div className={`adm-switch-track ${settings.showFloatingWhatsapp ? 'on' : ''}`}>
                  <div className="adm-switch-thumb" />
                </div>
                <span style={{ fontWeight: 600 }}>Display Floating WhatsApp Quick-Chat Button on Public Pages</span>
              </label>

              <div className="adm-field">
                <label className="adm-label">Instagram URL</label>
                <input type="text" className="adm-input" value={settings.instagramUrl} onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })} />
              </div>

              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label">LinkedIn URL</label>
                  <input type="text" className="adm-input" value={settings.linkedinUrl} onChange={(e) => setSettings({ ...settings, linkedinUrl: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Facebook URL</label>
                  <input type="text" className="adm-input" value={settings.facebookUrl} onChange={(e) => setSettings({ ...settings, facebookUrl: e.target.value })} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'nav' && (
        <div className="adm-grid-2">
          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">2-Tier Header Navigation Menu</h3>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-xs"
                onClick={() =>
                  setSettings({
                    ...settings,
                    navLinks: [
                      ...settings.navLinks,
                      { id: `nav-${Date.now()}`, label: 'NEW LINK', href: '/', tier: 2, active: true },
                    ],
                  })
                }
              >
                <Plus size={12} /> Add Menu Link
              </button>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {settings.navLinks.map((nl, idx) => (
                <div key={nl.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="text"
                    className="adm-input"
                    value={nl.label}
                    onChange={(e) => {
                      const next = [...settings.navLinks];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setSettings({ ...settings, navLinks: next });
                    }}
                  />
                  <input
                    type="text"
                    className="adm-input"
                    value={nl.href}
                    onChange={(e) => {
                      const next = [...settings.navLinks];
                      next[idx] = { ...next[idx], href: e.target.value };
                      setSettings({ ...settings, navLinks: next });
                    }}
                  />
                  <select
                    className="adm-select"
                    style={{ width: 115 }}
                    value={nl.tier}
                    onChange={(e) => {
                      const next = [...settings.navLinks];
                      next[idx] = { ...next[idx], tier: Number(e.target.value) as 1 | 2 };
                      setSettings({ ...settings, navLinks: next });
                    }}
                  >
                    <option value={1}>Row 1</option>
                    <option value={2}>Row 2</option>
                  </select>
                  <label
                    className="adm-switch"
                    onClick={() => {
                      const next = [...settings.navLinks];
                      next[idx] = { ...next[idx], active: !next[idx].active };
                      setSettings({ ...settings, navLinks: next });
                    }}
                  >
                    <div className={`adm-switch-track ${nl.active ? 'on' : ''}`}>
                      <div className="adm-switch-thumb" />
                    </div>
                  </label>
                  <button
                    type="button"
                    className="adm-btn adm-btn-danger adm-btn-xs"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        navLinks: settings.navLinks.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">Header CTA &amp; Footer Copy</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label">Header CTA Button Text</label>
                  <input type="text" className="adm-input" value={settings.headerCtaLabel} onChange={(e) => setSettings({ ...settings, headerCtaLabel: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Header CTA Destination</label>
                  <input type="text" className="adm-input" value={settings.headerCtaHref} onChange={(e) => setSettings({ ...settings, headerCtaHref: e.target.value })} />
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label">Footer Top CTA Strip Headline</label>
                <input type="text" className="adm-input" value={settings.footerCtaHeadline} onChange={(e) => setSettings({ ...settings, footerCtaHeadline: e.target.value })} />
              </div>

              <div className="adm-field">
                <label className="adm-label">Footer Brand Philosophy Paragraph</label>
                <textarea className="adm-textarea" rows={3} value={settings.footerBrandDescription} onChange={(e) => setSettings({ ...settings, footerBrandDescription: e.target.value })} />
              </div>

              <div className="adm-field">
                <label className="adm-label">Footer Excellence Badge Text</label>
                <input type="text" className="adm-input" value={settings.footerBadgeText} onChange={(e) => setSettings({ ...settings, footerBadgeText: e.target.value })} />
              </div>

              <div className="adm-field">
                <label className="adm-label">Copyright Line</label>
                <input type="text" className="adm-input" value={settings.copyrightText} onChange={(e) => setSettings({ ...settings, copyrightText: e.target.value })} />
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'seo' && (
        <div className="adm-card" style={{ maxWidth: 780 }}>
          <div className="adm-card-header">
            <h3 className="adm-card-title">Search Engine Metadata &amp; Analytics Tracking</h3>
          </div>
          <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="adm-field">
              <label className="adm-label">Default Meta Title</label>
              <input type="text" className="adm-input" value={settings.seoTitle} onChange={(e) => setSettings({ ...settings, seoTitle: e.target.value })} />
            </div>
            <div className="adm-field">
              <label className="adm-label">Meta Description</label>
              <textarea className="adm-textarea" rows={3} value={settings.seoDescription} onChange={(e) => setSettings({ ...settings, seoDescription: e.target.value })} />
            </div>
            <div className="adm-field">
              <label className="adm-label">Target SEO Keywords</label>
              <input type="text" className="adm-input" value={settings.seoKeywords} onChange={(e) => setSettings({ ...settings, seoKeywords: e.target.value })} />
            </div>

            <label
              className="adm-switch"
              onClick={() =>
                setSettings({
                  ...settings,
                  analyticsTrackingEnabled: !settings.analyticsTrackingEnabled,
                })
              }
            >
              <div className={`adm-switch-track ${settings.analyticsTrackingEnabled ? 'on' : ''}`}>
                <div className="adm-switch-thumb" />
              </div>
              <span style={{ fontWeight: 600 }}>
                Enable First-Party Real-Time Visitor &amp; Luminaire Telemetry Tracking
              </span>
            </label>
          </div>
        </div>
      )}

      {tab === 'security' && (
        <div className="adm-card" style={{ maxWidth: 560 }}>
          <div className="adm-card-header">
            <h3 className="adm-card-title"><Shield size={16} /> Admin Account Security</h3>
          </div>
          <form onSubmit={handlePasswordChange} className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="adm-field">
              <label className="adm-label">Signed-In Email</label>
              <input type="text" className="adm-input" value={currentUser.email} disabled style={{ backgroundColor: '#f1f5f9' }} />
            </div>
            <div className="adm-field">
              <label className="adm-label">Admin Display Name</label>
              <input
                type="text"
                className="adm-input"
                value={pwdForm.name}
                onChange={(e) => setPwdForm({ ...pwdForm, name: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label className="adm-label">Current Password *</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showCurrentPwd ? 'text' : 'password'}
                  required
                  className="adm-input"
                  style={{ paddingRight: 40 }}
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPwd((p) => !p)}
                  aria-label={showCurrentPwd ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 0,
                    padding: 4,
                    cursor: 'pointer',
                    color: '#64748b',
                    display: 'inline-flex',
                  }}
                >
                  {showCurrentPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div className="adm-field">
              <label className="adm-label">New Password (min 6 characters) *</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showNewPwd ? 'text' : 'password'}
                  required
                  minLength={6}
                  className="adm-input"
                  style={{ paddingRight: 40 }}
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd((p) => !p)}
                  aria-label={showNewPwd ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 0,
                    padding: 4,
                    cursor: 'pointer',
                    color: '#64748b',
                    display: 'inline-flex',
                  }}
                >
                  {showNewPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>
                Update Admin Password
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'backup' && (
        <div className="adm-grid-2">
          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">CMS Database Snapshot Backup &amp; Restore</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ margin: 0, color: '#475569' }}>
                Export the complete CMS database (products, projects, hero banners, inquiries, BOQ quotes, analytics, and settings) as a portable JSON file or restore from an existing snapshot.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="adm-btn adm-btn-primary" onClick={handleExportJsonBackup}>
                  <Download size={14} /> Export Full JSON Backup
                </button>
                <label className="adm-btn adm-btn-secondary" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> Import JSON Backup
                  <input type="file" accept=".json" onChange={handleImportJsonBackup} style={{ display: 'none' }} />
                </label>
              </div>
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">Factory Content Reset</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ margin: 0, color: '#475569' }}>
                Restore all products, projects, banners, and page copy back to the original codebase defaults while safely preserving your CRM inquiries and BOQ quotes.
              </p>
              <div>
                <button
                  type="button"
                  className="adm-btn adm-btn-danger"
                  onClick={async () => {
                    if (window.confirm('Reset CMS catalogue and site content to factory defaults? (Inquiries & Quotes will be preserved)')) {
                      await onMutate({ action: 'reset_defaults', preserveLeads: true });
                      await onReloadDb();
                      notify('CMS content restored to factory defaults');
                    }
                  }}
                >
                  Restore Default Catalogue &amp; Site Copy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="adm-card">
          <div className="adm-card-header">
            <h3 className="adm-card-title">Complete CMS Activity &amp; Security Audit Trail</h3>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Module</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {db.auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="adm-tabular" style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td><strong style={{ color: '#0f172a' }}>{log.actor}</strong></td>
                    <td>
                      <span
                        className={`adm-badge ${
                          log.action === 'DELETE' || log.action === 'RESET'
                            ? 'adm-badge-red'
                            : log.action === 'CREATE' || log.action === 'UPLOAD'
                            ? 'adm-badge-green'
                            : 'adm-badge-blue'
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td>{log.section}</td>
                    <td>{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

