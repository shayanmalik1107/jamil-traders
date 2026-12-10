'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Mail,
  Phone,
  FileText,
  Download,
  Trash2,
  X,
  Check,
  Paperclip,
  MessageSquare,
} from 'lucide-react';
import {
  CmsDatabase,
  ContactInquiryRecord,
  QuoteRequestRecord,
  InquiryStatus,
  LeadPriority,
} from '@/lib/cms-types';

const STATUS_OPTIONS: { value: InquiryStatus; label: string }[] = [
  { value: 'new', label: 'New / Unread' },
  { value: 'in_review', label: 'In Engineering Review' },
  { value: 'contacted', label: 'Client Contacted' },
  { value: 'site_visit', label: 'Site Visit Scheduled' },
  { value: 'quoted', label: 'Quotation Sent' },
  { value: 'won', label: 'Won / Approved' },
  { value: 'archived', label: 'Archived' },
];

const ENGINEERS = [
  'Malik Abdul Jamil',
  'Engr. Haris Jamil',
  'Zainab Rashid',
  'Tariq Mehmood',
];

function statusBadgeClass(s: InquiryStatus): string {
  switch (s) {
    case 'new':
      return 'adm-badge-red';
    case 'in_review':
    case 'contacted':
      return 'adm-badge-blue';
    case 'site_visit':
      return 'adm-badge-purple';
    case 'quoted':
      return 'adm-badge-amber';
    case 'won':
      return 'adm-badge-green';
    default:
      return 'adm-badge-slate';
  }
}

export default function CrmLeadsModule({
  db,
  onMutate,
  notify,
}: {
  db: CmsDatabase;
  onMutate: (payload: any) => Promise<any>;
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [tab, setTab] = useState<'quotes' | 'inquiries'>('quotes');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedQuote, setSelectedQuote] = useState<QuoteRequestRecord | null>(null);
  const [selectedInquiry, setSelectedInquiry] = useState<ContactInquiryRecord | null>(null);
  const [showNewInquiryModal, setShowNewInquiryModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newLeadForm, setNewLeadForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    projectType: 'Commercial Office',
    location: '',
    description: '',
    priority: 'high' as LeadPriority,
    estimatedValuePkr: 0,
    assignedTo: 'Engr. Haris Jamil',
    source: 'Phone / WhatsApp Direct',
  });

  const stats = useMemo(() => {
    const newInq = db.inquiries.filter((i) => i.status === 'new').length;
    const newQt = db.quotes.filter((q) => q.status === 'new').length;
    const totalQuotedUnits = db.quotes.reduce((s, q) => s + (q.totalUnits || 0), 0);
    const pipelineVal =
      db.inquiries.filter((i) => i.status !== 'archived').reduce((s, i) => s + (i.estimatedValuePkr || 0), 0) +
      db.quotes.filter((q) => q.status !== 'archived').reduce((s, q) => s + (q.estimatedValuePkr || 0), 0);
    const wonVal =
      db.inquiries.filter((i) => i.status === 'won').reduce((s, i) => s + (i.estimatedValuePkr || 0), 0) +
      db.quotes.filter((q) => q.status === 'won').reduce((s, q) => s + (q.estimatedValuePkr || 0), 0);
    return { newInq, newQt, totalQuotedUnits, pipelineVal, wonVal };
  }, [db.inquiries, db.quotes]);

  const filteredQuotes = useMemo(() => {
    return db.quotes.filter((q) => {
      if (statusFilter !== 'ALL' && q.status !== statusFilter) return false;
      if (search) {
        const s = search.toLowerCase();
        const match =
          q.id.toLowerCase().includes(s) ||
          q.name.toLowerCase().includes(s) ||
          q.company.toLowerCase().includes(s) ||
          q.email.toLowerCase().includes(s) ||
          q.projectLocation.toLowerCase().includes(s);
        if (!match) return false;
      }
      return true;
    });
  }, [db.quotes, search, statusFilter]);

  const filteredInquiries = useMemo(() => {
    return db.inquiries.filter((i) => {
      if (statusFilter !== 'ALL' && i.status !== statusFilter) return false;
      if (search) {
        const s = search.toLowerCase();
        const match =
          i.id.toLowerCase().includes(s) ||
          i.name.toLowerCase().includes(s) ||
          i.company.toLowerCase().includes(s) ||
          i.email.toLowerCase().includes(s) ||
          i.projectType.toLowerCase().includes(s) ||
          i.location.toLowerCase().includes(s);
        if (!match) return false;
      }
      return true;
    });
  }, [db.inquiries, search, statusFilter]);

  const handleSaveQuote = async (updated: QuoteRequestRecord) => {
    setSaving(true);
    try {
      await onMutate({ action: 'update_quote', quote: updated });
      setSelectedQuote(updated);
      notify(`Saved BOQ Quote ${updated.id}`);
    } catch (e: any) {
      notify(e.message || 'Save failed', true);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveInquiry = async (updated: ContactInquiryRecord) => {
    setSaving(true);
    try {
      await onMutate({ action: 'update_inquiry', inquiry: updated });
      setSelectedInquiry(updated);
      notify(`Saved Project Inquiry ${updated.id}`);
    } catch (e: any) {
      notify(e.message || 'Save failed', true);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateManualLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onMutate({
        action: 'update_inquiry',
        inquiry: {
          ...newLeadForm,
          status: 'new',
          adminNotes: 'Logged manually by admin team.',
        },
      });
      setShowNewInquiryModal(false);
      setTab('inquiries');
      notify('Logged new project inquiry into CRM');
    } catch (err: any) {
      notify(err.message || 'Error creating lead', true);
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    if (tab === 'quotes') {
      const rows = [
        ['ID', 'Date', 'Client', 'Company', 'Email', 'Phone', 'Location', 'SKUs', 'TotalUnits', 'EstimatedPKR', 'Status', 'AssignedTo'],
        ...filteredQuotes.map((q) => [
          q.id,
          q.createdAt,
          q.name,
          q.company,
          q.email,
          q.phone,
          q.projectLocation,
          String(q.items.length),
          String(q.totalUnits),
          String(q.estimatedValuePkr || 0),
          q.status,
          q.assignedTo || '',
        ]),
      ];
      const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'jameel-traders-boq-quotes.csv';
      a.click();
    } else {
      const rows = [
        ['ID', 'Date', 'Client', 'Company', 'Email', 'Phone', 'ProjectType', 'Location', 'EstimatedPKR', 'Status', 'AssignedTo', 'Attachment'],
        ...filteredInquiries.map((i) => [
          i.id,
          i.createdAt,
          i.name,
          i.company,
          i.email,
          i.phone,
          i.projectType,
          i.location,
          String(i.estimatedValuePkr || 0),
          i.status,
          i.assignedTo || '',
          i.attachmentName || '',
        ]),
      ];
      const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'jameel-traders-project-inquiries.csv';
      a.click();
    }
  };

  return (
    <div>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Inquiries, Leads &amp; BOQ Quote Requests CRM</h1>
          <p className="adm-page-subtitle">
            Manage project inquiries from /contact and itemized luminaire specification lists from the Project List Drawer.
          </p>
        </div>

        <div className="adm-header-actions">
          <button type="button" className="adm-btn adm-btn-secondary" onClick={exportCsv}>
            <Download size={14} /> Export {tab === 'quotes' ? 'BOQ Quotes' : 'Inquiries'} CSV
          </button>
          <button
            type="button"
            className="adm-btn adm-btn-brand"
            onClick={() => setShowNewInquiryModal(true)}
          >
            <Plus size={14} /> Log Manual Project Lead
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="adm-kpi-grid">
        <div className="adm-kpi-card">
          <span className="adm-kpi-label">BOQ Quote Requests</span>
          <div className="adm-kpi-value">{db.quotes.length}</div>
          <div className="adm-kpi-foot">
            {stats.newQt > 0 ? (
              <span className="adm-badge adm-badge-red">{stats.newQt} New Unread</span>
            ) : (
              <span className="adm-badge adm-badge-green">All Reviewed</span>
            )}
            <span>{stats.totalQuotedUnits.toLocaleString()} luminaire units</span>
          </div>
        </div>

        <div className="adm-kpi-card">
          <span className="adm-kpi-label">Project Inquiries</span>
          <div className="adm-kpi-value">{db.inquiries.length}</div>
          <div className="adm-kpi-foot">
            {stats.newInq > 0 ? (
              <span className="adm-badge adm-badge-red">{stats.newInq} New Unread</span>
            ) : (
              <span className="adm-badge adm-badge-green">All Reviewed</span>
            )}
            <span>{db.inquiries.filter((i) => i.attachmentName).length} with CAD/PDF drawings</span>
          </div>
        </div>

        <div className="adm-kpi-card">
          <span className="adm-kpi-label">Active Pipeline Value</span>
          <div className="adm-kpi-value">PKR {(stats.pipelineVal / 1_000_000).toFixed(2)}M</div>
          <div className="adm-kpi-foot">
            <span className="adm-badge adm-badge-blue">Estimated BOQ Value</span>
          </div>
        </div>

        <div className="adm-kpi-card">
          <span className="adm-kpi-label">Approved / Won Projects</span>
          <div className="adm-kpi-value">PKR {(stats.wonVal / 1_000_000).toFixed(2)}M</div>
          <div className="adm-kpi-foot">
            <span className="adm-badge adm-badge-green">Confirmed Orders</span>
          </div>
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-toolbar-left">
            <div className="adm-tabs">
              <button
                type="button"
                className={`adm-tab-btn ${tab === 'quotes' ? 'active' : ''}`}
                onClick={() => setTab('quotes')}
              >
                BOQ Specification Quotes ({db.quotes.length})
              </button>
              <button
                type="button"
                className={`adm-tab-btn ${tab === 'inquiries' ? 'active' : ''}`}
                onClick={() => setTab('inquiries')}
              >
                Contact Project Inquiries ({db.inquiries.length})
              </button>
            </div>

            <div className="adm-search-box">
              <Search size={14} className="adm-search-icon" />
              <input
                type="text"
                className="adm-input"
                placeholder="Search client, firm, location, ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="adm-select"
              style={{ width: 'auto' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Pipeline Stages</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {tab === 'quotes' ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Quote ID / Date</th>
                  <th>Client &amp; Practice</th>
                  <th>Project Location</th>
                  <th>Specified Luminaires</th>
                  <th style={{ textAlign: 'right' }}>Est. Value (PKR)</th>
                  <th>Assigned Engineer</th>
                  <th>Pipeline Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuotes.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 32, color: '#64748b' }}>
                      No BOQ quote requests match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredQuotes.map((q) => (
                    <tr key={q.id}>
                      <td className="adm-tabular">
                        <strong style={{ color: '#0f172a' }}>{q.id}</strong>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>
                          {new Date(q.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td>
                        <strong style={{ color: '#0f172a' }}>{q.name}</strong>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{q.company || q.email}</div>
                      </td>
                      <td>{q.projectLocation || 'Not specified'}</td>
                      <td>
                        <strong>{q.items.length} Models</strong>{' '}
                        <span className="adm-badge adm-badge-slate">{q.totalUnits} Units</span>
                      </td>
                      <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>
                        {(q.estimatedValuePkr || 0).toLocaleString()}
                      </td>
                      <td>{q.assignedTo || 'Unassigned'}</td>
                      <td>
                        <span className={`adm-badge ${statusBadgeClass(q.status)}`}>
                          {q.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="adm-btn adm-btn-primary adm-btn-sm"
                          onClick={() => setSelectedQuote(q)}
                        >
                          Inspect BOQ
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Inquiry ID / Date</th>
                  <th>Client &amp; Firm</th>
                  <th>Project Type &amp; Location</th>
                  <th>Attachment</th>
                  <th style={{ textAlign: 'right' }}>Est. Value (PKR)</th>
                  <th>Assigned To</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredInquiries.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 32, color: '#64748b' }}>
                      No project inquiries match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredInquiries.map((inq) => (
                    <tr key={inq.id}>
                      <td className="adm-tabular">
                        <strong style={{ color: '#0f172a' }}>{inq.id}</strong>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>
                          {new Date(inq.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td>
                        <strong style={{ color: '#0f172a' }}>{inq.name}</strong>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{inq.company || inq.email}</div>
                      </td>
                      <td>
                        <strong>{inq.projectType}</strong>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>{inq.location || '—'}</div>
                      </td>
                      <td>
                        {inq.attachmentName ? (
                          <span className="adm-badge adm-badge-blue">
                            <Paperclip size={11} /> {inq.attachmentName.slice(0, 18)}
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: 12 }}>None</span>
                        )}
                      </td>
                      <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>
                        {inq.estimatedValuePkr ? inq.estimatedValuePkr.toLocaleString() : '—'}
                      </td>
                      <td>{inq.assignedTo || 'Unassigned'}</td>
                      <td>
                        <span className={`adm-badge ${statusBadgeClass(inq.status)}`}>
                          {inq.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="adm-btn adm-btn-primary adm-btn-sm"
                          onClick={() => setSelectedInquiry(inq)}
                        >
                          Manage Lead
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* BOQ QUOTE INSPECTOR MODAL */}
      {selectedQuote && (
        <div className="adm-modal-overlay" onClick={() => setSelectedQuote(null)}>
          <div className="adm-modal adm-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <div>
                <h3 className="adm-modal-title">
                  BOQ Specification Quote {selectedQuote.id} — {selectedQuote.name}
                </h3>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Submitted {new Date(selectedQuote.createdAt).toLocaleString()} •{' '}
                  {selectedQuote.emailSent ? 'SMTP Notification Delivered' : 'Saved directly to CRM'}
                </span>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => setSelectedQuote(null)}
              >
                <X size={15} />
              </button>
            </div>

            <div className="adm-modal-body">
              {/* Quick Contact Bar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                  padding: '12px 16px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  marginBottom: 18,
                }}
              >
                <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: 13 }}>
                  <div>
                    <span style={{ color: '#64748b' }}>Firm:</span>{' '}
                    <strong>{selectedQuote.company || 'Private Client'}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>Location:</span>{' '}
                    <strong>{selectedQuote.projectLocation || 'Not specified'}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>Phone:</span>{' '}
                    <strong>{selectedQuote.phone}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <a
                    href={`https://wa.me/${selectedQuote.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                      `Hello ${selectedQuote.name}, regarding your Jameel Traders BOQ specification request (${selectedQuote.id})...`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adm-btn adm-btn-success adm-btn-sm"
                  >
                    <MessageSquare size={13} /> WhatsApp Client
                  </a>
                  <a
                    href={`mailto:${selectedQuote.email}?subject=Jameel%20Traders%20Specification%20Quotation%20(${selectedQuote.id})`}
                    className="adm-btn adm-btn-secondary adm-btn-sm"
                  >
                    <Mail size={13} /> Email Reply
                  </a>
                </div>
              </div>

              {/* Workflow Fields */}
              <div className="adm-form-grid-4" style={{ marginBottom: 18 }}>
                <div className="adm-field">
                  <label className="adm-label">Pipeline Stage</label>
                  <select
                    className="adm-select"
                    value={selectedQuote.status}
                    onChange={(e) =>
                      setSelectedQuote({ ...selectedQuote, status: e.target.value as InquiryStatus })
                    }
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Priority</label>
                  <select
                    className="adm-select"
                    value={selectedQuote.priority}
                    onChange={(e) =>
                      setSelectedQuote({ ...selectedQuote, priority: e.target.value as LeadPriority })
                    }
                  >
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Assigned Engineer</label>
                  <select
                    className="adm-select"
                    value={selectedQuote.assignedTo || ''}
                    onChange={(e) =>
                      setSelectedQuote({ ...selectedQuote, assignedTo: e.target.value })
                    }
                  >
                    <option value="">Unassigned</option>
                    {ENGINEERS.map((eng) => (
                      <option key={eng} value={eng}>
                        {eng}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Est. Quote Value (PKR)</label>
                  <input
                    type="number"
                    className="adm-input"
                    value={selectedQuote.estimatedValuePkr || 0}
                    onChange={(e) =>
                      setSelectedQuote({
                        ...selectedQuote,
                        estimatedValuePkr: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              {/* Itemized BOQ Table */}
              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, textTransform: 'uppercase' }}>
                Selected Luminaire Bill of Quantities ({selectedQuote.totalUnits} Total Units)
              </h4>
              <div className="adm-card" style={{ marginBottom: 18 }}>
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Luminaire Model</th>
                      <th>Category</th>
                      <th>Specifications</th>
                      <th style={{ textAlign: 'right' }}>Unit Rate (PKR)</th>
                      <th style={{ textAlign: 'right' }}>Qty</th>
                      <th style={{ textAlign: 'right' }}>Line Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedQuote.items.map((item, idx) => {
                      const rate = item.unitPricePkr || 0;
                      return (
                        <tr key={`${item.id}-${idx}`}>
                          <td><strong style={{ color: '#0f172a' }}>{item.name}</strong></td>
                          <td>{item.category}</td>
                          <td style={{ fontSize: 12 }}>
                            {[item.specs?.wattage, item.specs?.colorTemp, item.specs?.beamAngle, item.specs?.cri ? `CRI ${item.specs.cri}` : null]
                              .filter(Boolean)
                              .join(' • ')}
                          </td>
                          <td className="adm-tabular" style={{ textAlign: 'right' }}>
                            {rate.toLocaleString()}
                          </td>
                          <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>
                            {item.quantity}
                          </td>
                          <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>
                            PKR {(rate * item.quantity).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {selectedQuote.projectNotes && (
                <div style={{ marginBottom: 16 }}>
                  <label className="adm-label">Client Project Notes</label>
                  <div
                    style={{
                      marginTop: 5,
                      padding: 12,
                      backgroundColor: '#f8fafc',
                      borderLeft: '3px solid #c8102e',
                      fontSize: 13,
                    }}
                  >
                    {selectedQuote.projectNotes}
                  </div>
                </div>
              )}

              <div className="adm-field">
                <label className="adm-label">Internal Engineering &amp; Pricing Notes</label>
                <textarea
                  className="adm-textarea"
                  value={selectedQuote.adminNotes}
                  onChange={(e) =>
                    setSelectedQuote({ ...selectedQuote, adminNotes: e.target.value })
                  }
                  placeholder="Record discount approval, DIALux status, driver specs, or follow-up date..."
                />
              </div>
            </div>

            <div className="adm-modal-footer" style={{ justifyContent: 'space-between' }}>
              <button
                type="button"
                className="adm-btn adm-btn-danger"
                onClick={async () => {
                  await onMutate({ action: 'delete_quote', id: selectedQuote.id });
                  setSelectedQuote(null);
                  notify('Deleted BOQ quote');
                }}
              >
                <Trash2 size={14} /> Delete Quote
              </button>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="adm-btn adm-btn-secondary"
                  onClick={() => setSelectedQuote(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn-brand"
                  disabled={saving}
                  onClick={() => handleSaveQuote(selectedQuote)}
                >
                  <Check size={14} /> {saving ? 'Saving...' : 'Save Quote Record'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INQUIRY INSPECTOR MODAL */}
      {selectedInquiry && (
        <div className="adm-modal-overlay" onClick={() => setSelectedInquiry(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <div>
                <h3 className="adm-modal-title">
                  Project Inquiry {selectedInquiry.id} — {selectedInquiry.name}
                </h3>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  {new Date(selectedInquiry.createdAt).toLocaleString()} • Source: {selectedInquiry.source}
                </span>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => setSelectedInquiry(null)}
              >
                <X size={15} />
              </button>
            </div>

            <div className="adm-modal-body">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                  padding: '12px 16px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  marginBottom: 18,
                }}
              >
                <div style={{ fontSize: 13 }}>
                  <div><strong>{selectedInquiry.company || 'Direct Client'}</strong> • {selectedInquiry.projectType}</div>
                  <div style={{ color: '#64748b' }}>
                    {selectedInquiry.email} • {selectedInquiry.phone} • {selectedInquiry.location || 'Pakistan'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <a
                    href={`https://wa.me/${selectedInquiry.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adm-btn adm-btn-success adm-btn-sm"
                  >
                    <Phone size={13} /> WhatsApp
                  </a>
                  <a
                    href={`mailto:${selectedInquiry.email}?subject=Re:%20Jameel%20Traders%20Project%20Inquiry%20(${selectedInquiry.id})`}
                    className="adm-btn adm-btn-secondary adm-btn-sm"
                  >
                    <Mail size={13} /> Email
                  </a>
                </div>
              </div>

              <div className="adm-form-grid-4" style={{ marginBottom: 16 }}>
                <div className="adm-field">
                  <label className="adm-label">Status</label>
                  <select
                    className="adm-select"
                    value={selectedInquiry.status}
                    onChange={(e) =>
                      setSelectedInquiry({ ...selectedInquiry, status: e.target.value as InquiryStatus })
                    }
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Priority</label>
                  <select
                    className="adm-select"
                    value={selectedInquiry.priority}
                    onChange={(e) =>
                      setSelectedInquiry({ ...selectedInquiry, priority: e.target.value as LeadPriority })
                    }
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Assigned Engineer</label>
                  <select
                    className="adm-select"
                    value={selectedInquiry.assignedTo || ''}
                    onChange={(e) =>
                      setSelectedInquiry({ ...selectedInquiry, assignedTo: e.target.value })
                    }
                  >
                    <option value="">Unassigned</option>
                    {ENGINEERS.map((eng) => (
                      <option key={eng} value={eng}>
                        {eng}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Est. Project Value (PKR)</label>
                  <input
                    type="number"
                    className="adm-input"
                    value={selectedInquiry.estimatedValuePkr || 0}
                    onChange={(e) =>
                      setSelectedInquiry({
                        ...selectedInquiry,
                        estimatedValuePkr: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="adm-label">Project Briefing &amp; Vision</label>
                <div
                  style={{
                    marginTop: 5,
                    padding: 14,
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderLeft: '3px solid #0f172a',
                    borderRadius: 4,
                    lineHeight: 1.6,
                  }}
                >
                  {selectedInquiry.description || 'No description submitted.'}
                </div>
              </div>

              {selectedInquiry.attachmentName && (
                <div
                  style={{
                    marginBottom: 16,
                    padding: '10px 14px',
                    backgroundColor: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    color: '#1d4ed8',
                    fontWeight: 600,
                  }}
                >
                  <FileText size={16} />
                  <span>
                    Attached Drawing: {selectedInquiry.attachmentName}
                    {selectedInquiry.attachmentSizeBytes
                      ? ` (${(selectedInquiry.attachmentSizeBytes / 1024 / 1024).toFixed(2)} MB — delivered to notification inbox)`
                      : ''}
                  </span>
                </div>
              )}

              <div className="adm-field">
                <label className="adm-label">Admin &amp; Engineering Notes</label>
                <textarea
                  className="adm-textarea"
                  value={selectedInquiry.adminNotes}
                  onChange={(e) =>
                    setSelectedInquiry({ ...selectedInquiry, adminNotes: e.target.value })
                  }
                  placeholder="Add internal follow-up notes, site survey summary, or BOQ reference..."
                />
              </div>
            </div>

            <div className="adm-modal-footer" style={{ justifyContent: 'space-between' }}>
              <button
                type="button"
                className="adm-btn adm-btn-danger"
                onClick={async () => {
                  await onMutate({ action: 'delete_inquiry', id: selectedInquiry.id });
                  setSelectedInquiry(null);
                  notify('Deleted inquiry');
                }}
              >
                <Trash2 size={14} /> Delete
              </button>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="adm-btn adm-btn-secondary"
                  onClick={() => setSelectedInquiry(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn-brand"
                  disabled={saving}
                  onClick={() => handleSaveInquiry(selectedInquiry)}
                >
                  <Check size={14} /> {saving ? 'Saving...' : 'Save Inquiry'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL LEAD ENTRY MODAL */}
      {showNewInquiryModal && (
        <div className="adm-modal-overlay" onClick={() => setShowNewInquiryModal(false)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h3 className="adm-modal-title">Log Manual Walk-In / Phone / WhatsApp Project Lead</h3>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => setShowNewInquiryModal(false)}
              >
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleCreateManualLead}>
              <div className="adm-modal-body">
                <div className="adm-form-grid-2" style={{ marginBottom: 14 }}>
                  <div className="adm-field">
                    <label className="adm-label">Client Name *</label>
                    <input
                      type="text"
                      required
                      className="adm-input"
                      value={newLeadForm.name}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, name: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Company / Firm</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={newLeadForm.company}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, company: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Phone / WhatsApp *</label>
                    <input
                      type="text"
                      required
                      className="adm-input"
                      value={newLeadForm.phone}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Email Address</label>
                    <input
                      type="email"
                      className="adm-input"
                      value={newLeadForm.email}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Project Sector</label>
                    <select
                      className="adm-select"
                      value={newLeadForm.projectType}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, projectType: e.target.value })}
                    >
                      <option value="Residential Villa">Residential Villa</option>
                      <option value="Retail Flagship">Retail Flagship</option>
                      <option value="Commercial Office">Commercial Office</option>
                      <option value="Healthcare">Healthcare</option>
                      <option value="Landscape & Outdoor">Landscape &amp; Outdoor</option>
                      <option value="Hospitality">Hospitality</option>
                    </select>
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Project Location</label>
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="e.g. DHA Phase 8, Lahore"
                      value={newLeadForm.location}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, location: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Estimated Value (PKR)</label>
                    <input
                      type="number"
                      className="adm-input"
                      value={newLeadForm.estimatedValuePkr}
                      onChange={(e) =>
                        setNewLeadForm({ ...newLeadForm, estimatedValuePkr: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Assign Engineer</label>
                    <select
                      className="adm-select"
                      value={newLeadForm.assignedTo}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, assignedTo: e.target.value })}
                    >
                      {ENGINEERS.map((eng) => (
                        <option key={eng} value={eng}>
                          {eng}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Requirements / Scope Summary</label>
                  <textarea
                    className="adm-textarea"
                    value={newLeadForm.description}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="adm-modal-footer">
                <button
                  type="button"
                  className="adm-btn adm-btn-secondary"
                  onClick={() => setShowNewInquiryModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-brand" disabled={saving}>
                  <Plus size={14} /> Add to CRM Pipeline
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

