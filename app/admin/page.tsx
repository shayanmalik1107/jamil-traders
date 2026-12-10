'use client';

import React, { useCallback, useEffect, useState } from 'react';
import './admin.css';
import {
  LayoutDashboard,
  BarChart3,
  Inbox,
  Package,
  Briefcase,
  Home,
  Compass,
  Building2,
  FolderOpen,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  Lock,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { CmsDatabase } from '@/lib/cms-types';
import { OverviewDashboard, DeepAnalyticsCenter } from '@/components/admin/OverviewAnalyticsTabs';
import CrmLeadsModule from '@/components/admin/CrmLeadsModule';
import { ProductsCmsModule, ProjectsCmsModule } from '@/components/admin/CatalogModules';
import {
  HomepageCmsModule,
  ExpertiseIndustriesCmsModule,
  CompanyClientsCmsModule,
} from '@/components/admin/SiteContentModules';
import {
  MediaLibraryModule,
  SettingsAndSystemModule,
} from '@/components/admin/MediaAndSettingsModules';

type AdminSection =
  | 'overview'
  | 'analytics'
  | 'leads'
  | 'products'
  | 'projects'
  | 'homepage'
  | 'expertise'
  | 'company'
  | 'media'
  | 'settings';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function AdminPanelPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [db, setDb] = useState<CmsDatabase | null>(null);
  const [storageStatus, setStorageStatus] = useState<{
    mode: 'firebase' | 'local_disk';
    connected: boolean;
    projectId: string | null;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<AdminSection>('overview');
  const [settingsSubTab, setSettingsSubTab] = useState<'firebase' | 'brand' | undefined>(undefined);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Toast notification
  const [toast, setToast] = useState<{ msg: string; isErr?: boolean } | null>(null);

  const notify = useCallback((msg: string, isErr?: boolean) => {
    setToast({ msg, isErr });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3600);
  }, []);

  const loadDatabase = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/cms/admin', { cache: 'no-store' });
      if (res.status === 401) {
        setUser(null);
        setDb(null);
        return;
      }
      const data = await res.json();
      if (data && Array.isArray(data.products)) {
        setDb(data);
        if (data.storageStatus) {
          setStorageStatus(data.storageStatus);
        }
      }
    } catch (err) {
      console.error('Failed loading CMS database:', err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch('/api/cms/auth', { cache: 'no-store' });
        const data = await res.json();
        if (data.authenticated && data.user) {
          setUser(data.user);
          await loadDatabase();
        }
      } catch {
        // Not signed in
      } finally {
        setCheckingAuth(false);
      }
    };
    checkSession();
  }, [loadDatabase]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError(null);
    try {
      const res = await fetch('/api/cms/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Invalid credentials');
      }
      setUser(data.user);
      await loadDatabase();
      notify(`Welcome back, ${data.user.name}`);
    } catch (err: any) {
      setLoginError(err?.message || 'Sign-in failed');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/cms/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    setUser(null);
    setDb(null);
  };

  const handleMutate = useCallback(async (payload: any) => {
    const res = await fetch('/api/cms/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || 'CMS operation failed');
    }
    await loadDatabase();
    return data;
  }, [loadDatabase]);

  const handleSaveSection = useCallback(
    async (section: keyof CmsDatabase, data: any, summary: string) => {
      await handleMutate({
        action: 'save_section',
        section,
        data,
        summary,
      });
    },
    [handleMutate]
  );

  if (checkingAuth) {
    return (
      <div className="jt-admin-root">
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#0f172a',
            color: '#ffffff',
            fontWeight: 600,
          }}
        >
          Initializing Jameel Traders Enterprise CMS...
        </div>
      </div>
    );
  }

  // LOGIN GATE
  if (!user || !db) {
    return (
      <div className="jt-admin-root">
        <div className="adm-login-page">
          <div className="adm-login-card">
            <div className="adm-login-header">
              <div className="adm-login-brand-row">
                <div className="adm-login-logo-box">
                  <img src="/logojamiltraders.png" alt="Jameel Traders" className="adm-login-logo" />
                </div>
                <span className="adm-login-tag">CMS &amp; ANALYTICS</span>
              </div>
              <h1 className="adm-login-title">Admin Control Center</h1>
              <p className="adm-login-sub">
                Sign in to manage architectural luminaires, case studies, BOQ quotes, and real-time site analytics.
              </p>
            </div>

            <form onSubmit={handleLogin} className="adm-login-body">
              {loginError && (
                <div
                  style={{
                    padding: '10px 12px',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    borderRadius: 6,
                    fontSize: 12.5,
                    fontWeight: 600,
                    marginBottom: 14,
                  }}
                >
                  {loginError}
                </div>
              )}

              <div className="adm-field" style={{ marginBottom: 14 }}>
                <label className="adm-label">Admin Email</label>
                <input
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="Enter admin email"
                  className="adm-input"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
              </div>

              <div className="adm-field" style={{ marginBottom: 18 }}>
                <label className="adm-label">Password</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter password"
                    className="adm-input"
                    style={{ paddingRight: 40 }}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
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
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="adm-btn adm-btn-brand"
                disabled={loginLoading}
                style={{ width: '100%', padding: '10px 16px', fontSize: 13.5 }}
              >
                <Lock size={14} />
                <span>{loginLoading ? 'Authenticating...' : 'Sign In to Admin Panel'}</span>
              </button>

              <div style={{ marginTop: 16, textAlign: 'center' }}>
                <a href="/" style={{ fontSize: 12.5, color: '#475569', fontWeight: 600, textDecoration: 'none' }}>
                  ← Return to Public Website
                </a>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const unreadLeadsCount =
    db.inquiries.filter((i) => i.status === 'new').length +
    db.quotes.filter((q) => q.status === 'new').length;

  const sectionLabels: Record<AdminSection, string> = {
    overview: 'Executive Overview',
    analytics: 'Analytics & Telemetry',
    leads: 'Inquiries & BOQ Quotes CRM',
    products: 'Products & Optical Specs',
    projects: 'Portfolio Case Studies',
    homepage: 'Homepage, Hero & Certificates',
    expertise: 'Expertise & Industries',
    company: 'Company, Team & Clients',
    media: 'Media Asset Library',
    settings: 'Global Settings & Audit',
  };

  const navGroups: {
    group: string;
    items: { id: AdminSection; label: string; icon: React.ReactNode; count?: number; alert?: boolean }[];
  }[] = [
    {
      group: 'Intelligence & Telemetry',
      items: [
        { id: 'overview', label: 'Overview Dashboard', icon: <LayoutDashboard size={16} /> },
        { id: 'analytics', label: 'Deep Analytics', icon: <BarChart3 size={16} />, count: db.analyticsEvents.length },
      ],
    },
    {
      group: 'CRM & Specifications',
      items: [
        {
          id: 'leads',
          label: 'Inquiries & BOQ Quotes',
          icon: <Inbox size={16} />,
          count: unreadLeadsCount > 0 ? unreadLeadsCount : db.inquiries.length + db.quotes.length,
          alert: unreadLeadsCount > 0,
        },
      ],
    },
    {
      group: 'Catalogue & Portfolio',
      items: [
        { id: 'products', label: 'Products Catalogue', icon: <Package size={16} />, count: db.products.length },
        { id: 'projects', label: 'Projects / Case Studies', icon: <Briefcase size={16} />, count: db.projects.length },
      ],
    },
    {
      group: 'Website Content CMS',
      items: [
        { id: 'homepage', label: 'Homepage & Hero', icon: <Home size={16} />, count: db.heroBanners.length },
        { id: 'expertise', label: 'Expertise & Industries', icon: <Compass size={16} />, count: db.expertiseAreas.length + db.industries.length },
        { id: 'company', label: 'Company & Clients', icon: <Building2 size={16} />, count: db.partnerLogos.length },
        { id: 'media', label: 'Media Asset Library', icon: <FolderOpen size={16} /> },
      ],
    },
    {
      group: 'System Administration',
      items: [
        { id: 'settings', label: 'Settings & Audit Log', icon: <Settings size={16} /> },
      ],
    },
  ];

  return (
    <div className="jt-admin-root">
      <div className="adm-shell">
        {/* SIDEBAR */}
        <aside className={`adm-sidebar ${sidebarOpen ? 'open' : ''}`}>
          <div className="adm-sidebar-header">
            <div className="adm-sidebar-brand">
              <img src="/logojamiltraders.png" alt="Jameel Traders" className="adm-sidebar-logo" />
              <div className="adm-sidebar-brand-text">
                <span className="adm-sidebar-brand-title">JAMEEL TRADERS</span>
                <span className="adm-sidebar-brand-sub">Enterprise CMS v2.0</span>
              </div>
            </div>
          </div>

          <nav className="adm-sidebar-nav">
            {navGroups.map((grp) => (
              <div key={grp.group}>
                <div className="adm-nav-group-label">{grp.group}</div>
                <ul className="adm-nav-list">
                  {grp.items.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`adm-nav-btn ${activeTab === item.id ? 'active' : ''}`}
                        onClick={() => {
                          setActiveTab(item.id);
                          setSidebarOpen(false);
                        }}
                      >
                        <span className="adm-nav-btn-left">
                          {item.icon}
                          <span>{item.label}</span>
                        </span>
                        {typeof item.count === 'number' && (
                          <span className={`adm-nav-count ${item.alert ? 'alert' : ''}`}>
                            {item.count}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="adm-sidebar-footer">
            <div className="adm-user-box">
              <div className="adm-user-avatar">
                {user.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>
              <div className="adm-user-meta">
                <div className="adm-user-name">{user.name}</div>
                <div className="adm-user-role">{user.role}</div>
              </div>
            </div>

            <button
              type="button"
              className="adm-btn adm-btn-secondary adm-btn-sm"
              style={{
                width: '100%',
                backgroundColor: '#1e293b',
                color: '#e2e8f0',
                borderColor: '#334155',
              }}
              onClick={handleLogout}
            >
              <LogOut size={13} /> Sign Out
            </button>
          </div>
        </aside>

        {/* MAIN WORKSPACE */}
        <div className="adm-main-area">
          <header className="adm-topbar">
            <div className="adm-topbar-left">
              <button
                type="button"
                className="adm-mobile-toggle"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                aria-label="Toggle sidebar"
              >
                <Menu size={18} />
              </button>

              <div className="adm-breadcrumb">
                <span>CMS Workspace</span>
                <span>/</span>
                <span className="adm-breadcrumb-active">{sectionLabels[activeTab]}</span>
              </div>
            </div>

            <div className="adm-topbar-right">
              {storageStatus?.connected ? (
                <button
                  type="button"
                  className="adm-status-indicator"
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    setSettingsSubTab('firebase');
                    setActiveTab('settings');
                  }}
                  title="Connected to Firebase Cloud Firestore"
                >
                  <span className="adm-status-dot" />
                  <span>Firebase Live • {storageStatus.projectId}</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="adm-badge adm-badge-amber"
                  style={{ padding: '6px 11px', fontSize: 11.5, cursor: 'pointer' }}
                  onClick={() => {
                    setSettingsSubTab('firebase');
                    setActiveTab('settings');
                  }}
                  title="Click to connect Firebase Cloud Firestore for jamiltraders.com"
                >
                  Local Disk Mode • Connect Firebase →
                </button>
              )}

              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="adm-btn adm-btn-secondary adm-btn-sm"
              >
                <ExternalLink size={13} /> Open Live Site
              </a>
            </div>
          </header>

          <main className="adm-content">
            {activeTab === 'overview' && (
              <OverviewDashboard
                db={db}
                onNavigate={(t) => setActiveTab(t as AdminSection)}
                onRefresh={loadDatabase}
                refreshing={refreshing}
              />
            )}

            {activeTab === 'analytics' && (
              <DeepAnalyticsCenter
                db={db}
                onRefresh={loadDatabase}
                onClearSeedAnalytics={async () => {
                  if (
                    window.confirm(
                      'Reset all captured analytics events and product/project view counters back to 0?'
                    )
                  ) {
                    await handleMutate({ action: 'clear_seed_analytics' });
                    notify('All analytics counters reset to 0');
                  }
                }}
              />
            )}

            {activeTab === 'leads' && (
              <CrmLeadsModule db={db} onMutate={handleMutate} notify={notify} />
            )}

            {activeTab === 'products' && (
              <ProductsCmsModule db={db} onMutate={handleMutate} notify={notify} />
            )}

            {activeTab === 'projects' && (
              <ProjectsCmsModule db={db} onMutate={handleMutate} notify={notify} />
            )}

            {activeTab === 'homepage' && (
              <HomepageCmsModule db={db} onSaveSection={handleSaveSection} notify={notify} />
            )}

            {activeTab === 'expertise' && (
              <ExpertiseIndustriesCmsModule
                db={db}
                onSaveSection={handleSaveSection}
                notify={notify}
              />
            )}

            {activeTab === 'company' && (
              <CompanyClientsCmsModule db={db} onSaveSection={handleSaveSection} notify={notify} />
            )}

            {activeTab === 'media' && <MediaLibraryModule notify={notify} />}

            {activeTab === 'settings' && (
              <SettingsAndSystemModule
                db={db}
                currentUser={user}
                initialSubTab={settingsSubTab}
                onSaveSection={handleSaveSection}
                onMutate={handleMutate}
                onReloadDb={loadDatabase}
                notify={notify}
              />
            )}
          </main>
        </div>
      </div>

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className={`adm-toast ${toast.isErr ? 'error' : ''}`}>
          {toast.isErr ? (
            <AlertCircle size={16} style={{ color: '#f87171', flexShrink: 0 }} />
          ) : (
            <CheckCircle2 size={16} style={{ color: '#34d399', flexShrink: 0 }} />
          )}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}

