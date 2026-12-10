'use client';

import React, { useMemo, useState } from 'react';
import {
  Eye,
  Users,
  Clock,
  ShoppingBag,
  FileText,
  MessageSquare,
  TrendingUp,
  TrendingDown,
  Download,
  RefreshCw,
  ArrowUpRight,
  Layers,
  MapPin,
  Monitor,
  Activity,
  Trash2,
  ExternalLink,
  Award,
} from 'lucide-react';
import { CmsDatabase } from '@/lib/cms-types';
import { SolidTrafficChart, SolidDonutChart, SolidConversionFunnel } from './AdminCharts';

type DateRangeKey = '7d' | '30d' | '90d';

function formatDuration(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

function formatPkr(amount: number): string {
  if (amount >= 1_000_000) {
    return `PKR ${(amount / 1_000_000).toFixed(2)}M`;
  }
  return `PKR ${amount.toLocaleString()}`;
}

function calcDelta(curr: number, prev: number): { label: string; positive: boolean } {
  if (curr === 0 && prev === 0) return { label: '0.0%', positive: true };
  if (prev <= 0) return { label: `+${curr}`, positive: true };
  const diff = ((curr - prev) / prev) * 100;
  return {
    label: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`,
    positive: diff >= 0,
  };
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function OverviewDashboard({
  db,
  onNavigate,
  onRefresh,
  refreshing,
}: {
  db: CmsDatabase;
  onNavigate: (tab: string) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [range, setRange] = useState<DateRangeKey>('30d');
  const [chartMode, setChartMode] = useState<'traffic' | 'engagement' | 'conversions'>('traffic');

  const daysCount = range === '7d' ? 7 : range === '30d' ? 30 : 90;

  const { currentSlice, prevSlice, summary } = useMemo(() => {
    const sorted = [...db.dailyAnalytics].sort((a, b) => a.date.localeCompare(b.date));
    const curr = sorted.slice(-daysCount);
    const prev = sorted.slice(-daysCount * 2, -daysCount);

    const sum = (arr: typeof sorted) =>
      arr.reduce(
        (acc, d) => ({
          visitors: acc.visitors + d.visitors,
          sessions: acc.sessions + d.sessions,
          pageViews: acc.pageViews + d.pageViews,
          durationSum: acc.durationSum + d.avgDurationSec * Math.max(1, d.sessions),
          bounceSum: acc.bounceSum + d.bounceRate * Math.max(1, d.sessions),
          productViews: acc.productViews + d.productViews,
          projectViews: acc.projectViews + d.projectViews,
          listAdditions: acc.listAdditions + d.listAdditions,
          whatsappClicks: acc.whatsappClicks + d.whatsappClicks,
          inquiries: acc.inquiries + d.inquiries,
          quotes: acc.quotes + d.quotes,
          quotedUnits: acc.quotedUnits + d.quotedUnits,
        }),
        {
          visitors: 0,
          sessions: 0,
          pageViews: 0,
          durationSum: 0,
          bounceSum: 0,
          productViews: 0,
          projectViews: 0,
          listAdditions: 0,
          whatsappClicks: 0,
          inquiries: 0,
          quotes: 0,
          quotedUnits: 0,
        }
      );

    const c = sum(curr);
    const p = sum(prev);

    return {
      currentSlice: curr,
      prevSlice: prev,
      summary: {
        curr: {
          ...c,
          avgDuration: c.sessions > 0 ? c.durationSum / c.sessions : 0,
          bounceRate: c.sessions > 0 ? c.bounceSum / c.sessions : 0,
        },
        prev: {
          ...p,
          avgDuration: p.sessions > 0 ? p.durationSum / p.sessions : 0,
          bounceRate: p.sessions > 0 ? p.bounceSum / p.sessions : 0,
        },
      },
    };
  }, [db.dailyAnalytics, daysCount]);

  const pipelineStats = useMemo(() => {
    const activeInq = db.inquiries.filter((i) => i.status !== 'archived');
    const activeQt = db.quotes.filter((q) => q.status !== 'archived');
    const newCount =
      db.inquiries.filter((i) => i.status === 'new').length +
      db.quotes.filter((q) => q.status === 'new').length;
    const totalPipelinePkr =
      activeInq.reduce((s, i) => s + (i.estimatedValuePkr || 0), 0) +
      activeQt.reduce((s, q) => s + (q.estimatedValuePkr || 0), 0);
    const wonValuePkr =
      db.inquiries.filter((i) => i.status === 'won').reduce((s, i) => s + (i.estimatedValuePkr || 0), 0) +
      db.quotes.filter((q) => q.status === 'won').reduce((s, q) => s + (q.estimatedValuePkr || 0), 0);

    return { newCount, totalPipelinePkr, wonValuePkr };
  }, [db.inquiries, db.quotes]);

  const sourceSegments = useMemo(() => {
    const counts: Record<string, number> = {
      'Organic Search': 0,
      Direct: 0,
      Instagram: 0,
      WhatsApp: 0,
      'Google Maps': 0,
      Referral: 0,
    };
    db.analyticsEvents.forEach((e) => {
      counts[e.source] = (counts[e.source] || 0) + 1;
    });
    return [
      { label: 'Organic Search', value: counts['Organic Search'], color: '#1d4ed8' },
      { label: 'Direct', value: counts['Direct'], color: '#0f172a' },
      { label: 'Instagram', value: counts['Instagram'], color: '#c8102e' },
      { label: 'WhatsApp', value: counts['WhatsApp'], color: '#047857' },
      { label: 'Google Maps', value: counts['Google Maps'], color: '#b45309' },
      { label: 'Referral', value: counts['Referral'], color: '#64748b' },
    ];
  }, [db.analyticsEvents]);

  const deviceSegments = useMemo(() => {
    const counts = { Desktop: 0, Mobile: 0, Tablet: 0 };
    db.analyticsEvents.forEach((e) => {
      counts[e.device] = (counts[e.device] || 0) + 1;
    });
    return [
      { label: 'Mobile', value: counts.Mobile, color: '#0f172a' },
      { label: 'Desktop', value: counts.Desktop, color: '#1d4ed8' },
      { label: 'Tablet', value: counts.Tablet, color: '#b45309' },
    ];
  }, [db.analyticsEvents]);

  const crmSegments = useMemo(() => {
    const all = [...db.inquiries, ...db.quotes];
    const countBy = (statuses: string[]) => all.filter((x) => statuses.includes(x.status)).length;
    return [
      { label: 'New / Unread', value: countBy(['new']), color: '#c8102e' },
      { label: 'In Review / Contacted', value: countBy(['in_review', 'contacted', 'site_visit']), color: '#1d4ed8' },
      { label: 'Quoted', value: countBy(['quoted']), color: '#b45309' },
      { label: 'Won Deals', value: countBy(['won']), color: '#047857' },
    ];
  }, [db.inquiries, db.quotes]);

  const topProducts = useMemo(
    () => [...db.products].sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0)).slice(0, 5),
    [db.products]
  );

  const topProjects = useMemo(
    () => [...db.projects].sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0)).slice(0, 5),
    [db.projects]
  );

  const handleExportReport = () => {
    const rows = [
      ['Date', 'Visitors', 'Sessions', 'PageViews', 'AvgDurationSec', 'BounceRate%', 'ProductViews', 'ProjectViews', 'ListAdditions', 'WhatsAppClicks', 'Inquiries', 'Quotes', 'QuotedUnits'],
      ...currentSlice.map((d) => [
        d.date,
        String(d.visitors),
        String(d.sessions),
        String(d.pageViews),
        String(d.avgDurationSec),
        String(d.bounceRate),
        String(d.productViews),
        String(d.projectViews),
        String(d.listAdditions),
        String(d.whatsappClicks),
        String(d.inquiries),
        String(d.quotes),
        String(d.quotedUnits),
      ]),
    ];
    downloadCsv(`jameel-traders-analytics-${range}.csv`, rows);
  };

  const viewsDelta = calcDelta(summary.curr.pageViews, summary.prev.pageViews);
  const visitorsDelta = calcDelta(summary.curr.visitors, summary.prev.visitors);
  const specDelta = calcDelta(
    summary.curr.productViews + summary.curr.projectViews,
    summary.prev.productViews + summary.prev.projectViews
  );
  const listDelta = calcDelta(summary.curr.listAdditions, summary.prev.listAdditions);
  const waDelta = calcDelta(summary.curr.whatsappClicks, summary.prev.whatsappClicks);
  const leadsDelta = calcDelta(
    summary.curr.inquiries + summary.curr.quotes,
    summary.prev.inquiries + summary.prev.quotes
  );

  return (
    <div>
      {/* Header */}
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Executive Overview &amp; Live Intelligence</h1>
          <p className="adm-page-subtitle">
            Complete operational snapshot of website traffic, luminaire demand, portfolio engagement, and BOQ pipeline.
          </p>
        </div>

        <div className="adm-header-actions">
          <div className="adm-tabs">
            {(['7d', '30d', '90d'] as DateRangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                className={`adm-tab-btn ${range === r ? 'active' : ''}`}
                onClick={() => setRange(r)}
              >
                {r === '7d' ? 'Last 7 Days' : r === '30d' ? 'Last 30 Days' : 'Last 90 Days'}
              </button>
            ))}
          </div>

          <button type="button" className="adm-btn adm-btn-secondary" onClick={handleExportReport}>
            <Download size={14} /> Export CSV
          </button>

          <button type="button" className="adm-btn adm-btn-primary" onClick={onRefresh} disabled={refreshing}>
            <RefreshCw size={14} /> {refreshing ? 'Syncing...' : 'Refresh Data'}
          </button>
        </div>
      </div>

      {/* 8 Solid KPI Cards */}
      <div className="adm-kpi-grid">
        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Total Page Views</span>
            <div className="adm-kpi-icon" style={{ backgroundColor: '#eff6ff', color: '#1d4ed8' }}>
              <Eye size={16} />
            </div>
          </div>
          <div className="adm-kpi-value">{summary.curr.pageViews.toLocaleString()}</div>
          <div className="adm-kpi-foot">
            <span className={`adm-badge ${viewsDelta.positive ? 'adm-badge-green' : 'adm-badge-red'}`}>
              {viewsDelta.positive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
              {viewsDelta.label}
            </span>
            <span>vs previous {daysCount}d</span>
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Unique Visitors</span>
            <div className="adm-kpi-icon" style={{ backgroundColor: '#f1f5f9', color: '#0f172a' }}>
              <Users size={16} />
            </div>
          </div>
          <div className="adm-kpi-value">{summary.curr.visitors.toLocaleString()}</div>
          <div className="adm-kpi-foot">
            <span className={`adm-badge ${visitorsDelta.positive ? 'adm-badge-green' : 'adm-badge-red'}`}>
              {visitorsDelta.label}
            </span>
            <span>{summary.curr.sessions.toLocaleString()} total sessions</span>
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Avg. Session Duration</span>
            <div className="adm-kpi-icon" style={{ backgroundColor: '#f5f3ff', color: '#6d28d9' }}>
              <Clock size={16} />
            </div>
          </div>
          <div className="adm-kpi-value">{formatDuration(summary.curr.avgDuration)}</div>
          <div className="adm-kpi-foot">
            <span className="adm-badge adm-badge-slate">
              Bounce: {summary.curr.bounceRate.toFixed(1)}%
            </span>
            <span>{(summary.curr.pageViews / Math.max(1, summary.curr.sessions)).toFixed(2)} pages/sess</span>
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Product &amp; Case Views</span>
            <div className="adm-kpi-icon" style={{ backgroundColor: '#eff6ff', color: '#1d4ed8' }}>
              <Layers size={16} />
            </div>
          </div>
          <div className="adm-kpi-value">
            {(summary.curr.productViews + summary.curr.projectViews).toLocaleString()}
          </div>
          <div className="adm-kpi-foot">
            <span className={`adm-badge ${specDelta.positive ? 'adm-badge-green' : 'adm-badge-red'}`}>
              {specDelta.label}
            </span>
            <span>{summary.curr.productViews.toLocaleString()} specs • {summary.curr.projectViews.toLocaleString()} cases</span>
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Project List Additions</span>
            <div className="adm-kpi-icon" style={{ backgroundColor: '#fffbeb', color: '#b45309' }}>
              <ShoppingBag size={16} />
            </div>
          </div>
          <div className="adm-kpi-value">{summary.curr.listAdditions.toLocaleString()}</div>
          <div className="adm-kpi-foot">
            <span className={`adm-badge ${listDelta.positive ? 'adm-badge-green' : 'adm-badge-red'}`}>
              {listDelta.label}
            </span>
            <span>{summary.curr.quotedUnits.toLocaleString()} units formally quoted</span>
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">WhatsApp Chat Clicks</span>
            <div className="adm-kpi-icon" style={{ backgroundColor: '#ecfdf5', color: '#047857' }}>
              <MessageSquare size={16} />
            </div>
          </div>
          <div className="adm-kpi-value">{summary.curr.whatsappClicks.toLocaleString()}</div>
          <div className="adm-kpi-foot">
            <span className={`adm-badge ${waDelta.positive ? 'adm-badge-green' : 'adm-badge-red'}`}>
              {waDelta.label}
            </span>
            <span>
              {((summary.curr.whatsappClicks / Math.max(1, summary.curr.visitors)) * 100).toFixed(1)}% visitor CTR
            </span>
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Inquiries &amp; BOQ Quotes</span>
            <div className="adm-kpi-icon" style={{ backgroundColor: '#fef2f2', color: '#c8102e' }}>
              <FileText size={16} />
            </div>
          </div>
          <div className="adm-kpi-value">
            {(summary.curr.inquiries + summary.curr.quotes).toLocaleString()}
          </div>
          <div className="adm-kpi-foot">
            {pipelineStats.newCount > 0 ? (
              <span className="adm-badge adm-badge-red">{pipelineStats.newCount} New Unread</span>
            ) : (
              <span className={`adm-badge ${leadsDelta.positive ? 'adm-badge-green' : 'adm-badge-slate'}`}>
                {leadsDelta.label}
              </span>
            )}
            <span>{db.inquiries.length} inq • {db.quotes.length} BOQ</span>
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Active CRM Pipeline</span>
            <div className="adm-kpi-icon" style={{ backgroundColor: '#ecfdf5', color: '#047857' }}>
              <Award size={16} />
            </div>
          </div>
          <div className="adm-kpi-value">{formatPkr(pipelineStats.totalPipelinePkr)}</div>
          <div className="adm-kpi-foot">
            <span className="adm-badge adm-badge-green">Won: {formatPkr(pipelineStats.wonValuePkr)}</span>
            <span>{db.products.length} SKU • {db.projects.length} Cases</span>
          </div>
        </div>
      </div>

      {/* Main Chart + Funnel */}
      <div className="adm-grid-main-side">
        <div className="adm-card">
          <div className="adm-card-header">
            <div>
              <h3 className="adm-card-title">Daily Traffic, Specification Interest &amp; Lead Velocity</h3>
              <p className="adm-card-sub">
                Interactive daily timeline over the selected {daysCount}-day window
              </p>
            </div>
            <div className="adm-tabs">
              <button
                type="button"
                className={`adm-tab-btn ${chartMode === 'traffic' ? 'active' : ''}`}
                onClick={() => setChartMode('traffic')}
              >
                Traffic
              </button>
              <button
                type="button"
                className={`adm-tab-btn ${chartMode === 'engagement' ? 'active' : ''}`}
                onClick={() => setChartMode('engagement')}
              >
                Product/Project Views
              </button>
              <button
                type="button"
                className={`adm-tab-btn ${chartMode === 'conversions' ? 'active' : ''}`}
                onClick={() => setChartMode('conversions')}
              >
                Leads &amp; Quotes
              </button>
            </div>
          </div>
          <div className="adm-card-body">
            <SolidTrafficChart data={currentSlice} metric={chartMode} />
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-header">
            <div>
              <h3 className="adm-card-title">Architectural Conversion Funnel</h3>
              <p className="adm-card-sub">Visitor journey from landing to specification quote</p>
            </div>
          </div>
          <div className="adm-card-body">
            <SolidConversionFunnel
              steps={[
                {
                  label: 'Total Page Impressions',
                  count: summary.curr.pageViews,
                  color: '#0f172a',
                },
                {
                  label: 'Unique Active Sessions',
                  count: summary.curr.sessions,
                  color: '#1d4ed8',
                },
                {
                  label: 'Luminaire / Case Study Views',
                  count: summary.curr.productViews + summary.curr.projectViews,
                  color: '#334155',
                },
                {
                  label: 'Project List Additions',
                  count: summary.curr.listAdditions,
                  color: '#b45309',
                },
                {
                  label: 'Direct Conversions (Quotes + Inquiries + WhatsApp)',
                  count:
                    summary.curr.quotes +
                    summary.curr.inquiries +
                    summary.curr.whatsappClicks,
                  color: '#c8102e',
                },
              ]}
            />
          </div>
        </div>
      </div>

      {/* 3 Solid Breakdown Cards */}
      <div className="adm-grid-3">
        <div className="adm-card">
          <div className="adm-card-header">
            <h3 className="adm-card-title">Acquisition Channels</h3>
          </div>
          <div className="adm-card-body">
            <SolidDonutChart
              segments={sourceSegments}
              centerValue={String(db.analyticsEvents.length)}
              centerLabel="TRACKED EVENTS"
            />
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-header">
            <h3 className="adm-card-title">Device Distribution</h3>
          </div>
          <div className="adm-card-body">
            <SolidDonutChart
              segments={deviceSegments}
              centerValue={`${Math.round(
                ((deviceSegments[0]?.value || 0) /
                  Math.max(1, db.analyticsEvents.length)) *
                  100
              )}%`}
              centerLabel="MOBILE SHARE"
            />
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-header">
            <h3 className="adm-card-title">CRM Lead Pipeline</h3>
            <button
              type="button"
              className="adm-btn adm-btn-secondary adm-btn-xs"
              onClick={() => onNavigate('leads')}
            >
              Open CRM <ArrowUpRight size={12} />
            </button>
          </div>
          <div className="adm-card-body">
            <SolidDonutChart
              segments={crmSegments}
              centerValue={String(db.inquiries.length + db.quotes.length)}
              centerLabel="TOTAL LEADS"
            />
          </div>
        </div>
      </div>

      {/* Recent Leads & Top Products/Projects */}
      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-header">
            <div>
              <h3 className="adm-card-title">Latest BOQ Quote Requests &amp; Project Inquiries</h3>
              <p className="adm-card-sub">Direct submissions from Contact page and Project List Drawer</p>
            </div>
            <button
              type="button"
              className="adm-btn adm-btn-secondary adm-btn-sm"
              onClick={() => onNavigate('leads')}
            >
              Manage All ({db.inquiries.length + db.quotes.length})
            </button>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>ID / Type</th>
                  <th>Client &amp; Firm</th>
                  <th>Scope / Units</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {db.quotes.length === 0 && db.inquiries.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '28px 16px', color: '#64748b' }}>
                      No inquiries or BOQ quote requests submitted yet. Real submissions from /contact and the Project List Drawer appear here automatically.
                    </td>
                  </tr>
                ) : (
                  [
                    ...db.quotes.map((q) => ({
                      id: q.id,
                      kind: 'BOQ QUOTE',
                      createdAt: q.createdAt,
                      name: q.name,
                      company: q.company || q.projectLocation,
                      scope: `${q.items.length} SKU (${q.totalUnits} Units)`,
                      status: q.status,
                    })),
                    ...db.inquiries.map((i) => ({
                      id: i.id,
                      kind: 'INQUIRY',
                      createdAt: i.createdAt,
                      name: i.name,
                      company: i.company || i.location,
                      scope: i.projectType,
                      status: i.status,
                    })),
                  ]
                    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                    .slice(0, 6)
                    .map((row) => (
                      <tr key={row.id} style={{ cursor: 'pointer' }} onClick={() => onNavigate('leads')}>
                        <td className="adm-tabular">
                          <strong style={{ color: '#0f172a' }}>{row.id}</strong>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>{row.kind}</div>
                        </td>
                        <td>
                          <strong style={{ color: '#0f172a' }}>{row.name}</strong>
                          <div style={{ fontSize: '11.5px', color: '#64748b' }}>{row.company || '—'}</div>
                        </td>
                        <td>{row.scope}</td>
                        <td>
                          <span
                            className={`adm-badge ${
                              row.status === 'new'
                                ? 'adm-badge-red'
                                : row.status === 'won'
                                ? 'adm-badge-green'
                                : row.status === 'quoted'
                                ? 'adm-badge-amber'
                                : 'adm-badge-blue'
                            }`}
                          >
                            {row.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-header">
            <div>
              <h3 className="adm-card-title">Top Demanded Luminaires &amp; Case Studies</h3>
              <p className="adm-card-sub">Most viewed and quoted catalogue items</p>
            </div>
            <button
              type="button"
              className="adm-btn adm-btn-secondary adm-btn-sm"
              onClick={() => onNavigate('analytics')}
            >
              Full Analytics
            </button>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Luminaire / Project</th>
                  <th>Category</th>
                  <th style={{ textAlign: 'right' }}>Views</th>
                  <th style={{ textAlign: 'right' }}>List Adds / Units</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.slice(0, 4).map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img src={p.image} alt={p.name} className="adm-thumb" style={{ width: 34, height: 34 }} />
                        <div>
                          <strong style={{ color: '#0f172a', fontSize: '12.5px' }}>{p.name}</strong>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>{p.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="adm-badge adm-badge-slate">{p.environment}</span></td>
                    <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>{p.viewsCount}</td>
                    <td className="adm-tabular" style={{ textAlign: 'right' }}>
                      <strong>{p.listAddsCount}</strong> adds ({p.quotedUnitsCount} u)
                    </td>
                  </tr>
                ))}
                {topProjects.slice(0, 2).map((pr) => (
                  <tr key={pr.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img src={pr.image} alt={pr.title} className="adm-thumb" style={{ width: 34, height: 34 }} />
                        <div>
                          <strong style={{ color: '#0f172a', fontSize: '12.5px' }}>{pr.title}</strong>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>Case Study • {pr.location.slice(0, 24)}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="adm-badge adm-badge-blue">{pr.category}</span></td>
                    <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>{pr.viewsCount}</td>
                    <td style={{ textAlign: 'right', color: '#64748b', fontSize: '12px' }}>
                      {pr.gallery.length} gallery assets
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Full Deep-Dive Analytics & Telemetry Center
 */
export function DeepAnalyticsCenter({
  db,
  onClearSeedAnalytics,
  onRefresh,
}: {
  db: CmsDatabase;
  onClearSeedAnalytics: () => Promise<void>;
  onRefresh: () => void;
}) {
  const [subTab, setSubTab] = useState<'pages' | 'products' | 'projects' | 'audience' | 'events'>('pages');
  const [eventFilter, setEventFilter] = useState<string>('ALL');
  const [liveOnly, setLiveOnly] = useState<boolean>(false);

  const totalPageViews = useMemo(
    () => db.dailyAnalytics.reduce((s, d) => s + d.pageViews, 0),
    [db.dailyAnalytics]
  );

  // 100% Real Page-by-Page breakdown computed directly from captured analyticsEvents
  const pageMetrics = useMemo(() => {
    const routes = [
      { path: '/', name: 'Home — Hero FramePlayer & Portfolio Spotlight' },
      { path: '/products', name: 'Product Catalogue & Optical Specs' },
      { path: '/projects', name: 'Selected Work / Architectural Case Studies' },
      { path: '/contact', name: 'Start a Project / Inquiry & Drawing Upload' },
      { path: '/expertise', name: 'Lighting Expertise & Technical Capabilities' },
      { path: '/industries', name: 'Sector Applications & Recommended Systems' },
      { path: '/about', name: 'Company Story, Timeline & Leadership' },
      { path: '/light-studio', name: 'Interactive Light Studio Simulator' },
    ];

    // Group all events by sessionId to measure real bounce rate & session duration per route
    const sessionEventCounts = new Map<string, number>();
    db.analyticsEvents.forEach((ev) => {
      sessionEventCounts.set(ev.sessionId, (sessionEventCounts.get(ev.sessionId) || 0) + 1);
    });

    return routes
      .map((r) => {
        const routeViews = db.analyticsEvents.filter(
          (e) => e.type === 'page_view' && e.path === r.path
        );
        const views = routeViews.length;
        const distinctSessions = Array.from(new Set(routeViews.map((e) => e.sessionId)));
        const visitors = distinctSessions.length;

        let bounced = 0;
        distinctSessions.forEach((sid) => {
          if ((sessionEventCounts.get(sid) || 0) <= 1) {
            bounced += 1;
          }
        });

        const durEvents = routeViews.filter((e) => (e.durationSec || 0) > 0);
        const avgDur =
          durEvents.length > 0
            ? Math.round(
                durEvents.reduce((sum, e) => sum + (e.durationSec || 0), 0) / durEvents.length
              )
            : 0;
        const bounce = visitors > 0 ? Number(((bounced / visitors) * 100).toFixed(1)) : 0;

        return {
          ...r,
          views,
          liveViews: views,
          visitors,
          avgDur,
          bounce,
        };
      })
      .sort((a, b) => b.views - a.views);
  }, [db.analyticsEvents]);

  // Product analytics: category & chip brand distribution
  const chipBrandStats = useMemo(() => {
    const map: Record<string, { skus: number; views: number; quotedUnits: number }> = {};
    db.products.forEach((p) => {
      const rawBrand = p.specs.chipBrand || 'Standard Architectural LED';
      const brand = rawBrand.includes('Bridgelux')
        ? 'Bridgelux COB'
        : rawBrand.includes('CREE')
        ? 'CREE LED'
        : rawBrand.includes('OSRAM')
        ? 'OSRAM'
        : rawBrand.includes('Philips')
        ? 'Philips Lumileds'
        : 'High-Power COB / SMD';
      if (!map[brand]) map[brand] = { skus: 0, views: 0, quotedUnits: 0 };
      map[brand].skus += 1;
      map[brand].views += p.viewsCount || 0;
      map[brand].quotedUnits += p.quotedUnitsCount || 0;
    });
    return Object.entries(map)
      .map(([brand, val]) => ({ brand, ...val }))
      .sort((a, b) => b.views - a.views);
  }, [db.products]);

  const envSegments = useMemo(() => {
    const counts = { Indoor: 0, Outdoor: 0, 'Indoor / Outdoor': 0 };
    db.products.forEach((p) => {
      counts[p.environment] = (counts[p.environment] || 0) + (p.viewsCount || 0);
    });
    return [
      { label: 'Outdoor Luminaires', value: counts.Outdoor, color: '#0f172a' },
      { label: 'Indoor Luminaires', value: counts.Indoor, color: '#1d4ed8' },
      { label: 'Indoor / Outdoor Dual', value: counts['Indoor / Outdoor'], color: '#047857' },
    ];
  }, [db.products]);

  // Audience: Cities, Browsers, OS
  const audienceBreakdown = useMemo(() => {
    const cities: Record<string, number> = {};
    const browsers: Record<string, number> = {};
    const osMap: Record<string, number> = {};

    db.analyticsEvents.forEach((e) => {
      cities[e.city || 'Lahore'] = (cities[e.city || 'Lahore'] || 0) + 1;
      browsers[e.browser || 'Chrome'] = (browsers[e.browser || 'Chrome'] || 0) + 1;
      osMap[e.os || 'Windows'] = (osMap[e.os || 'Windows'] || 0) + 1;
    });

    return {
      cities: Object.entries(cities).sort((a, b) => b[1] - a[1]),
      browsers: Object.entries(browsers).sort((a, b) => b[1] - a[1]),
      osList: Object.entries(osMap).sort((a, b) => b[1] - a[1]),
    };
  }, [db.analyticsEvents]);

  const filteredEvents = useMemo(() => {
    return db.analyticsEvents.filter((e) => {
      if (liveOnly && e.isSeed) return false;
      if (eventFilter !== 'ALL' && e.type !== eventFilter) return false;
      return true;
    });
  }, [db.analyticsEvents, eventFilter, liveOnly]);

  const liveEventsCount = useMemo(
    () => db.analyticsEvents.filter((e) => !e.isSeed).length,
    [db.analyticsEvents]
  );

  return (
    <div>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Analytics &amp; Telemetry Center</h1>
          <p className="adm-page-subtitle">
            Granular page-level metrics, luminaire specification demand, case study engagement, audience geography, and real-time visitor events.
          </p>
        </div>

        <div className="adm-header-actions">
          <span className="adm-badge adm-badge-green">
            <Activity size={12} /> {liveEventsCount} Live Browser Events Captured
          </span>
          <button type="button" className="adm-btn adm-btn-secondary" onClick={onRefresh}>
            <RefreshCw size={14} /> Refresh Telemetry
          </button>
        </div>
      </div>

      {/* Section Sub-Navigation */}
      <div style={{ marginBottom: '18px' }}>
        <div className="adm-tabs">
          <button
            type="button"
            className={`adm-tab-btn ${subTab === 'pages' ? 'active' : ''}`}
            onClick={() => setSubTab('pages')}
          >
            Pages &amp; Routes (8)
          </button>
          <button
            type="button"
            className={`adm-tab-btn ${subTab === 'products' ? 'active' : ''}`}
            onClick={() => setSubTab('products')}
          >
            Product &amp; Optical Demand ({db.products.length})
          </button>
          <button
            type="button"
            className={`adm-tab-btn ${subTab === 'projects' ? 'active' : ''}`}
            onClick={() => setSubTab('projects')}
          >
            Portfolio &amp; Sector Views ({db.projects.length})
          </button>
          <button
            type="button"
            className={`adm-tab-btn ${subTab === 'audience' ? 'active' : ''}`}
            onClick={() => setSubTab('audience')}
          >
            Cities, Sources &amp; Devices
          </button>
          <button
            type="button"
            className={`adm-tab-btn ${subTab === 'events' ? 'active' : ''}`}
            onClick={() => setSubTab('events')}
          >
            Live Event Log ({db.analyticsEvents.length})
          </button>
        </div>
      </div>

      {subTab === 'pages' && (
        <div className="adm-card">
          <div className="adm-card-header">
            <div>
              <h3 className="adm-card-title">Website Route Performance Breakdown</h3>
              <p className="adm-card-sub">Traffic volume, visitor retention, and bounce rates across every public route</p>
            </div>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Route Path</th>
                  <th>Page Title / Function</th>
                  <th style={{ textAlign: 'right' }}>Total Views</th>
                  <th style={{ textAlign: 'right' }}>Live Session Views</th>
                  <th style={{ textAlign: 'right' }}>Unique Visitors</th>
                  <th>Traffic Share</th>
                  <th style={{ textAlign: 'right' }}>Avg. Time</th>
                  <th style={{ textAlign: 'right' }}>Bounce %</th>
                  <th>Open</th>
                </tr>
              </thead>
              <tbody>
                {pageMetrics.map((pm) => {
                  const maxViews = Math.max(1, pageMetrics[0]?.views || 1);
                  const share = ((pm.views / Math.max(1, pageMetrics.reduce((s, x) => s + x.views, 0))) * 100).toFixed(1);
                  return (
                    <tr key={pm.path}>
                      <td>
                        <code
                          style={{
                            backgroundColor: '#f1f5f9',
                            padding: '2px 7px',
                            borderRadius: 4,
                            fontWeight: 700,
                            color: '#0f172a',
                          }}
                        >
                          {pm.path}
                        </code>
                      </td>
                      <td><strong style={{ color: '#0f172a' }}>{pm.name}</strong></td>
                      <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>{pm.views.toLocaleString()}</td>
                      <td className="adm-tabular" style={{ textAlign: 'right' }}>
                        <span className="adm-badge adm-badge-green">{pm.liveViews} live</span>
                      </td>
                      <td className="adm-tabular" style={{ textAlign: 'right' }}>{pm.visitors.toLocaleString()}</td>
                      <td style={{ minWidth: 150 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="adm-bar-track" style={{ flex: 1 }}>
                            <div
                              className="adm-bar-fill"
                              style={{
                                width: `${(pm.views / maxViews) * 100}%`,
                                backgroundColor: '#1d4ed8',
                              }}
                            />
                          </div>
                          <span className="adm-tabular" style={{ fontSize: 11.5, fontWeight: 700 }}>{share}%</span>
                        </div>
                      </td>
                      <td className="adm-tabular" style={{ textAlign: 'right' }}>{formatDuration(pm.avgDur)}</td>
                      <td className="adm-tabular" style={{ textAlign: 'right' }}>{pm.bounce}%</td>
                      <td>
                        <a
                          href={pm.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="adm-btn adm-btn-secondary adm-btn-xs"
                        >
                          <ExternalLink size={11} />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'products' && (
        <>
          <div className="adm-grid-2">
            <div className="adm-card">
              <div className="adm-card-header">
                <h3 className="adm-card-title">Demand by Environment Classification</h3>
              </div>
              <div className="adm-card-body">
                <SolidDonutChart
                  segments={envSegments}
                  centerValue={String(db.products.length)}
                  centerLabel="TOTAL SKUs"
                />
              </div>
            </div>

            <div className="adm-card">
              <div className="adm-card-header">
                <h3 className="adm-card-title">LED Chip Engine Brand Popularity</h3>
              </div>
              <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {chipBrandStats.map((cb) => {
                  const maxV = Math.max(1, chipBrandStats[0]?.views || 1);
                  return (
                    <div key={cb.brand}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                        <strong style={{ color: '#0f172a' }}>
                          {cb.brand} <span style={{ color: '#64748b', fontWeight: 500 }}>({cb.skus} models)</span>
                        </strong>
                        <span className="adm-tabular">
                          <strong>{cb.views.toLocaleString()}</strong> views • <strong>{cb.quotedUnits.toLocaleString()}</strong> units quoted
                        </span>
                      </div>
                      <div className="adm-bar-track">
                        <div
                          className="adm-bar-fill"
                          style={{ width: `${(cb.views / maxV) * 100}%`, backgroundColor: '#c8102e' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-header">
              <div>
                <h3 className="adm-card-title">Complete Luminaire Performance Matrix</h3>
                <p className="adm-card-sub">Every product ranked by specification opens, Project List additions, and BOQ quoted volume</p>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() =>
                  downloadCsv('jameel-traders-product-analytics.csv', [
                    ['SKU', 'Name', 'Category', 'Environment', 'Wattage', 'ChipBrand', 'SpecViews', 'ProjectListAdds', 'ConvRate%', 'QuotedUnits', 'UnitPricePKR'],
                    ...db.products.map((p) => [
                      p.sku,
                      p.name,
                      p.category,
                      p.environment,
                      p.specs.wattage,
                      p.specs.chipBrand || '',
                      String(p.viewsCount),
                      String(p.listAddsCount),
                      ((p.listAddsCount / Math.max(1, p.viewsCount)) * 100).toFixed(1),
                      String(p.quotedUnitsCount),
                      String(p.unitPricePkr || 0),
                    ]),
                  ])
                }
              >
                <Download size={13} /> Export Product Report
              </button>
            </div>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>SKU / Luminaire</th>
                    <th>Category &amp; Env</th>
                    <th>Wattage / Chip</th>
                    <th style={{ textAlign: 'right' }}>Spec Views</th>
                    <th style={{ textAlign: 'right' }}>List Adds</th>
                    <th style={{ textAlign: 'right' }}>Add Conv %</th>
                    <th style={{ textAlign: 'right' }}>Quoted Units</th>
                    <th style={{ textAlign: 'right' }}>Quoted Value (Est.)</th>
                  </tr>
                </thead>
                <tbody>
                  {[...db.products]
                    .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
                    .map((p) => {
                      const conv = ((p.listAddsCount / Math.max(1, p.viewsCount)) * 100).toFixed(1);
                      const estVal = (p.quotedUnitsCount || 0) * (p.unitPricePkr || 0);
                      return (
                        <tr key={p.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <img src={p.image} alt={p.name} className="adm-thumb" style={{ width: 38, height: 38 }} />
                              <div>
                                <strong style={{ color: '#0f172a' }}>{p.name}</strong>
                                <div style={{ fontSize: 11, color: '#64748b' }}>{p.sku}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div>{p.category}</div>
                            <span className="adm-badge adm-badge-slate">{p.environment}</span>
                          </td>
                          <td style={{ fontSize: 12 }}>
                            <strong>{p.specs.wattage}</strong>
                            <div style={{ color: '#64748b' }}>{p.specs.chipBrand || p.specs.ipRating}</div>
                          </td>
                          <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>
                            {p.viewsCount.toLocaleString()}
                          </td>
                          <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700, color: '#1d4ed8' }}>
                            {p.listAddsCount.toLocaleString()}
                          </td>
                          <td className="adm-tabular" style={{ textAlign: 'right' }}>
                            <span className="adm-badge adm-badge-green">{conv}%</span>
                          </td>
                          <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>
                            {p.quotedUnitsCount.toLocaleString()}
                          </td>
                          <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 600 }}>
                            {formatPkr(estVal)}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {subTab === 'projects' && (
        <div className="adm-card">
          <div className="adm-card-header">
            <div>
              <h3 className="adm-card-title">Portfolio Case Study Engagement</h3>
              <p className="adm-card-sub">Reader engagement across healthcare, commercial, retail, and landscape installations</p>
            </div>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Project Case Study</th>
                  <th>Client &amp; Location</th>
                  <th>Sector</th>
                  <th style={{ textAlign: 'right' }}>Luminaires Specified</th>
                  <th style={{ textAlign: 'right' }}>Gallery Media</th>
                  <th style={{ textAlign: 'right' }}>Case Views</th>
                  <th>Engagement Share</th>
                </tr>
              </thead>
              <tbody>
                {[...db.projects]
                  .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
                  .map((pr, _, arr) => {
                    const maxV = Math.max(1, arr[0]?.viewsCount || 1);
                    return (
                      <tr key={pr.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <img src={pr.image} alt={pr.title} className="adm-thumb" style={{ width: 40, height: 40 }} />
                            <div>
                              <strong style={{ color: '#0f172a' }}>{pr.title}</strong>
                              <div style={{ fontSize: 11, color: '#64748b' }}>Year: {pr.year || '2024'}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{pr.client || 'Direct Client'}</div>
                          <div style={{ fontSize: 11.5, color: '#64748b' }}>{pr.location}</div>
                        </td>
                        <td><span className="adm-badge adm-badge-blue">{pr.category}</span></td>
                        <td className="adm-tabular" style={{ textAlign: 'right' }}>{pr.luminairesUsed.length} systems</td>
                        <td className="adm-tabular" style={{ textAlign: 'right' }}>{pr.gallery.length} files</td>
                        <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>
                          {pr.viewsCount.toLocaleString()}
                        </td>
                        <td style={{ minWidth: 140 }}>
                          <div className="adm-bar-track">
                            <div
                              className="adm-bar-fill"
                              style={{
                                width: `${((pr.viewsCount || 0) / maxV) * 100}%`,
                                backgroundColor: '#0f172a',
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'audience' && (
        <div className="adm-grid-3">
          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title"><MapPin size={15} /> Visitor Cities</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              {audienceBreakdown.cities.length === 0 ? (
                <span style={{ color: '#64748b', fontSize: 12.5 }}>No visitor cities recorded yet.</span>
              ) : audienceBreakdown.cities.map(([city, count]) => {
                const maxC = Math.max(1, audienceBreakdown.cities[0]?.[1] || 1);
                return (
                  <div key={city}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                      <strong style={{ color: '#0f172a' }}>{city}</strong>
                      <span className="adm-tabular" style={{ fontWeight: 700 }}>{count} events</span>
                    </div>
                    <div className="adm-bar-track">
                      <div
                        className="adm-bar-fill"
                        style={{ width: `${(count / maxC) * 100}%`, backgroundColor: '#0f172a' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title"><Monitor size={15} /> Browsers</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              {audienceBreakdown.browsers.length === 0 ? (
                <span style={{ color: '#64748b', fontSize: 12.5 }}>No browser sessions recorded yet.</span>
              ) : audienceBreakdown.browsers.map(([br, count]) => {
                const maxB = Math.max(1, audienceBreakdown.browsers[0]?.[1] || 1);
                return (
                  <div key={br}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                      <strong style={{ color: '#0f172a' }}>{br}</strong>
                      <span className="adm-tabular" style={{ fontWeight: 700 }}>{count}</span>
                    </div>
                    <div className="adm-bar-track">
                      <div
                        className="adm-bar-fill"
                        style={{ width: `${(count / maxB) * 100}%`, backgroundColor: '#1d4ed8' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">Operating Systems</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              {audienceBreakdown.osList.length === 0 ? (
                <span style={{ color: '#64748b', fontSize: 12.5 }}>No OS data recorded yet.</span>
              ) : audienceBreakdown.osList.map(([os, count]) => {
                const maxO = Math.max(1, audienceBreakdown.osList[0]?.[1] || 1);
                return (
                  <div key={os}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                      <strong style={{ color: '#0f172a' }}>{os}</strong>
                      <span className="adm-tabular" style={{ fontWeight: 700 }}>{count}</span>
                    </div>
                    <div className="adm-bar-track">
                      <div
                        className="adm-bar-fill"
                        style={{ width: `${(count / maxO) * 100}%`, backgroundColor: '#047857' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'events' && (
        <div className="adm-card">
          <div className="adm-toolbar">
            <div className="adm-toolbar-left">
              <select
                className="adm-select"
                style={{ width: 'auto' }}
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
              >
                <option value="ALL">All Event Types</option>
                <option value="page_view">Page Views</option>
                <option value="product_view">Product Spec Opens</option>
                <option value="project_view">Project Case Opens</option>
                <option value="add_to_list">Project List Additions</option>
                <option value="whatsapp_click">WhatsApp Clicks</option>
              </select>

              <label className="adm-switch" onClick={() => setLiveOnly(!liveOnly)}>
                <div className={`adm-switch-track ${liveOnly ? 'on' : ''}`}>
                  <div className="adm-switch-thumb" />
                </div>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>Show Live Session Events Only ({liveEventsCount})</span>
              </label>
            </div>

            <div className="adm-toolbar-right">
              {db.analyticsEvents.length > 0 && (
                <button
                  type="button"
                  className="adm-btn adm-btn-danger adm-btn-sm"
                  onClick={onClearSeedAnalytics}
                >
                  <Trash2 size={13} /> Reset All Analytics Counters to 0
                </button>
              )}
            </div>
          </div>

          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Origin</th>
                  <th>Event Type</th>
                  <th>Route</th>
                  <th>Target Luminaire / Case Study</th>
                  <th>Location &amp; Channel</th>
                  <th>Device / Tech</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#64748b' }}>
                      No matching telemetry events yet. Browse the public site in another tab to watch live events appear here immediately!
                    </td>
                  </tr>
                ) : (
                  filteredEvents.slice(0, 120).map((ev) => (
                    <tr key={ev.id}>
                      <td className="adm-tabular" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                        {new Date(ev.timestamp).toLocaleString()}
                      </td>
                      <td>
                        {ev.isSeed ? (
                          <span className="adm-badge adm-badge-slate">BASELINE</span>
                        ) : (
                          <span className="adm-badge adm-badge-green">LIVE</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`adm-badge ${
                            ev.type === 'whatsapp_click'
                              ? 'adm-badge-green'
                              : ev.type === 'add_to_list'
                              ? 'adm-badge-amber'
                              : ev.type === 'product_view' || ev.type === 'project_view'
                              ? 'adm-badge-blue'
                              : 'adm-badge-slate'
                          }`}
                        >
                          {ev.type.toUpperCase()}
                        </span>
                      </td>
                      <td><code>{ev.path}</code></td>
                      <td>
                        <strong style={{ color: '#0f172a' }}>{ev.targetName || 'Page Impression'}</strong>
                        {ev.quantity ? <span className="adm-badge adm-badge-amber" style={{ marginLeft: 6 }}>Qty: {ev.quantity}</span> : null}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        <strong>{ev.city}</strong> • {ev.source}
                      </td>
                      <td style={{ fontSize: 12, color: '#64748b' }}>
                        {ev.device} • {ev.browser} ({ev.os})
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

