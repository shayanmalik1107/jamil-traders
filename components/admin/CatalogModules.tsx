'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Copy,
  X,
  Check,
  Image as ImageIcon,
  Film,
  ExternalLink,
} from 'lucide-react';
import { CmsDatabase, CmsProduct, CmsProject } from '@/lib/cms-types';
import MediaPickerModal from './MediaPickerModal';

const PRODUCT_CATEGORY_SLUGS: CmsProduct['categorySlug'][] = [
  'outdoor',
  'interior',
  'architectural',
  'commercial',
  'decorative',
  'retail',
  'exterior',
  'facade',
  'landscape',
  'led-solutions',
];

const PROJECT_CATEGORY_SLUGS: CmsProject['categorySlug'][] = [
  'outdoor',
  'commercial',
  'retail',
  'healthcare',
  'residential',
  'institutional',
  'government',
];

const EMPTY_PRODUCT: CmsProduct = {
  id: '',
  sku: 'JT-NEW-100',
  name: '',
  category: 'Interior Lighting',
  categorySlug: 'interior',
  environment: 'Indoor',
  status: 'published',
  featured: false,
  unitPricePkr: 5500,
  stockStatus: 'in_stock',
  image: '/p1.png',
  gallery: ['/p1.png'],
  shapeImages: [],
  video: '',
  description: '',
  applications: ['Luxury Residences & Villas', 'Commercial Showrooms'],
  specs: {
    type: '',
    wattage: '12W',
    lumenOutput: '110 lm/W',
    colorTemp: '3000K / 4000K',
    ipRating: 'IP20',
    beamAngle: '24° / 36°',
    chipBrand: 'Bridgelux',
    cri: '95Ra',
    powerFactor: '0.95',
    voltage: 'AC85–265V',
    dimensions: '',
    optics: '',
    material: 'Die-Cast Aluminium',
    finishColor: '',
    warranty: '3 Years Warranty',
    lifetime: '≥ 50,000 Hours',
    controlType: '',
    effect: '',
    patterns: '',
    projectionRatio: '',
    projectionDistance: '',
    ledDensity: '',
    operatingTemp: '',
    frequency: '',
    outputParam: '',
  },
  viewsCount: 0,
  listAddsCount: 0,
  quotedUnitsCount: 0,
  updatedAt: new Date().toISOString(),
};

export function ProductsCmsModule({
  db,
  onMutate,
  notify,
}: {
  db: CmsDatabase;
  onMutate: (payload: any) => Promise<any>;
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [envFilter, setEnvFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [editing, setEditing] = useState<CmsProduct | null>(null);
  const [editorTab, setEditorTab] = useState<'general' | 'specs' | 'media'>('general');
  const [pickerTarget, setPickerTarget] = useState<'primary' | 'gallery' | 'shape' | 'video' | null>(null);
  const [newAppText, setNewAppText] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return db.products.filter((p) => {
      if (envFilter !== 'ALL' && p.environment !== envFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (search) {
        const s = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(s) ||
          p.sku.toLowerCase().includes(s) ||
          p.category.toLowerCase().includes(s) ||
          (p.specs.chipBrand || '').toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [db.products, search, envFilter, statusFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await onMutate({ action: 'upsert_product', product: editing });
      setEditing(null);
      notify(`Saved luminaire "${editing.name}" — live catalogue updated!`);
    } catch (err: any) {
      notify(err.message || 'Failed to save product', true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (p: CmsProduct) => {
    const nextStatus = p.status === 'published' ? 'draft' : 'published';
    await onMutate({
      action: 'upsert_product',
      product: { ...p, status: nextStatus },
    });
    notify(`"${p.name}" marked as ${nextStatus.toUpperCase()}`);
  };

  const handleDuplicate = async (p: CmsProduct) => {
    const copy: CmsProduct = {
      ...p,
      id: `prod-${Date.now()}`,
      name: `${p.name} (Copy)`,
      sku: `${p.sku}-CPY`,
      status: 'draft',
      viewsCount: 0,
      listAddsCount: 0,
      quotedUnitsCount: 0,
    };
    await onMutate({ action: 'upsert_product', product: copy });
    notify(`Duplicated "${p.name}" as Draft`);
  };

  const updateSpec = (key: keyof CmsProduct['specs'], val: string) => {
    if (!editing) return;
    setEditing({
      ...editing,
      specs: {
        ...editing.specs,
        [key]: val,
      },
    });
  };

  return (
    <div>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Products &amp; Optical Specifications CMS</h1>
          <p className="adm-page-subtitle">
            Create, edit, price, and publish architectural luminaires, technical datasheets, gobo patterns, and demo videos.
          </p>
        </div>

        <div className="adm-header-actions">
          <a
            href="/products"
            target="_blank"
            rel="noopener noreferrer"
            className="adm-btn adm-btn-secondary"
          >
            <ExternalLink size={14} /> View Live Catalogue
          </a>
          <button
            type="button"
            className="adm-btn adm-btn-brand"
            onClick={() => {
              setEditing({
                ...EMPTY_PRODUCT,
                sku: `JT-LUM-${101 + db.products.length}`,
              });
              setEditorTab('general');
            }}
          >
            <Plus size={14} /> Add New Luminaire
          </button>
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
                placeholder="Search SKU, luminaire name, chip brand..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="adm-select"
              style={{ width: 'auto' }}
              value={envFilter}
              onChange={(e) => setEnvFilter(e.target.value)}
            >
              <option value="ALL">All Environments</option>
              <option value="Indoor">Indoor</option>
              <option value="Outdoor">Outdoor</option>
              <option value="Indoor / Outdoor">Indoor / Outdoor</option>
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses ({db.products.length})</option>
              <option value="published">Published ({db.products.filter((p) => p.status === 'published').length})</option>
              <option value="draft">Drafts ({db.products.filter((p) => p.status === 'draft').length})</option>
            </select>
          </div>

          <div className="adm-toolbar-right">
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Showing <strong>{filtered.length}</strong> of {db.products.length} luminaires
            </span>
          </div>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Luminaire / SKU</th>
                <th>Category &amp; Environment</th>
                <th>Key Optical Specs</th>
                <th style={{ textAlign: 'right' }}>BOQ Rate (PKR)</th>
                <th>Stock</th>
                <th style={{ textAlign: 'right' }}>Views / Adds</th>
                <th>Visibility</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <img src={p.image} alt={p.name} className="adm-thumb" />
                      <div>
                        <strong style={{ color: '#0f172a', display: 'block' }}>{p.name}</strong>
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>
                          {p.sku} {p.video ? '• Has Video' : ''}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{p.category}</div>
                    <span className="adm-badge adm-badge-slate">{p.environment}</span>
                  </td>
                  <td style={{ fontSize: 12 }}>
                    <div><strong>{p.specs.wattage}</strong> • {p.specs.colorTemp}</div>
                    <div style={{ color: '#64748b' }}>
                      {p.specs.chipBrand || 'LED'} • {p.specs.ipRating} {p.specs.cri ? `• CRI ${p.specs.cri}` : ''}
                    </div>
                  </td>
                  <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>
                    {(p.unitPricePkr || 0).toLocaleString()}
                  </td>
                  <td>
                    <span
                      className={`adm-badge ${
                        p.stockStatus === 'in_stock'
                          ? 'adm-badge-green'
                          : p.stockStatus === 'made_to_order'
                          ? 'adm-badge-blue'
                          : p.stockStatus === 'low_stock'
                          ? 'adm-badge-amber'
                          : 'adm-badge-red'
                      }`}
                    >
                      {(p.stockStatus || 'in_stock').replace(/_/g, ' ').toUpperCase()}
                    </span>
                  </td>
                  <td className="adm-tabular" style={{ textAlign: 'right', fontSize: 12 }}>
                    <strong>{p.viewsCount}</strong> views
                    <div style={{ color: '#64748b' }}>{p.listAddsCount} adds</div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`adm-badge ${p.status === 'published' ? 'adm-badge-green' : 'adm-badge-amber'}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleToggleStatus(p)}
                      title="Click to toggle Published / Draft"
                    >
                      {p.status.toUpperCase()}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary adm-btn-sm"
                        onClick={() => {
                          setEditing(JSON.parse(JSON.stringify(p)));
                          setEditorTab('general');
                        }}
                        title="Edit Specifications & Media"
                      >
                        <Edit3 size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary adm-btn-sm"
                        onClick={() => handleDuplicate(p)}
                        title="Duplicate Product"
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={async () => {
                          if (window.confirm(`Delete "${p.name}" from the catalogue?`)) {
                            await onMutate({ action: 'delete_product', id: p.id });
                            notify(`Deleted "${p.name}"`);
                          }
                        }}
                        title="Delete Product"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FULL PRODUCT EDITOR MODAL */}
      {editing && (
        <div className="adm-modal-overlay" onClick={() => setEditing(null)}>
          <div className="adm-modal adm-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <div>
                <h3 className="adm-modal-title">
                  {editing.id ? `Edit Luminaire: ${editing.name}` : 'Create New Architectural Luminaire'}
                </h3>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  All fields synchronize immediately with the /products catalogue and Project List BOQ drawer.
                </span>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => setEditing(null)}
              >
                <X size={15} />
              </button>
            </div>

            <div className="adm-toolbar">
              <div className="adm-tabs">
                <button
                  type="button"
                  className={`adm-tab-btn ${editorTab === 'general' ? 'active' : ''}`}
                  onClick={() => setEditorTab('general')}
                >
                  1. General, Pricing &amp; Applications
                </button>
                <button
                  type="button"
                  className={`adm-tab-btn ${editorTab === 'specs' ? 'active' : ''}`}
                  onClick={() => setEditorTab('specs')}
                >
                  2. Full Optical &amp; Electrical Specs (25 Fields)
                </button>
                <button
                  type="button"
                  className={`adm-tab-btn ${editorTab === 'media' ? 'active' : ''}`}
                  onClick={() => setEditorTab('media')}
                >
                  3. Images, Gobo Shapes &amp; Demo Video
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="adm-modal-body">
                {editorTab === 'general' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="adm-form-grid-3">
                      <div className="adm-field" style={{ gridColumn: 'span 2' }}>
                        <label className="adm-label">Luminaire Model Name *</label>
                        <input
                          type="text"
                          required
                          className="adm-input"
                          value={editing.name}
                          onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                          placeholder="e.g. Adjustable COB Linear Downlight Multi-Head"
                        />
                      </div>

                      <div className="adm-field">
                        <label className="adm-label">SKU / Catalogue Code</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={editing.sku}
                          onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="adm-form-grid-4">
                      <div className="adm-field">
                        <label className="adm-label">Display Category Label</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={editing.category}
                          onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                          placeholder="e.g. Outdoor Lighting"
                        />
                      </div>

                      <div className="adm-field">
                        <label className="adm-label">Filter Slug</label>
                        <select
                          className="adm-select"
                          value={editing.categorySlug}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              categorySlug: e.target.value as CmsProduct['categorySlug'],
                            })
                          }
                        >
                          {PRODUCT_CATEGORY_SLUGS.map((slug) => (
                            <option key={slug} value={slug}>
                              {slug}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="adm-field">
                        <label className="adm-label">Environment</label>
                        <select
                          className="adm-select"
                          value={editing.environment}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              environment: e.target.value as CmsProduct['environment'],
                            })
                          }
                        >
                          <option value="Indoor">Indoor</option>
                          <option value="Outdoor">Outdoor</option>
                          <option value="Indoor / Outdoor">Indoor / Outdoor</option>
                        </select>
                      </div>

                      <div className="adm-field">
                        <label className="adm-label">Publish Status</label>
                        <select
                          className="adm-select"
                          value={editing.status}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              status: e.target.value as 'published' | 'draft',
                            })
                          }
                        >
                          <option value="published">Published (Live)</option>
                          <option value="draft">Draft (Hidden)</option>
                        </select>
                      </div>
                    </div>

                    <div className="adm-form-grid-3">
                      <div className="adm-field">
                        <label className="adm-label">Internal BOQ Unit Price (PKR)</label>
                        <input
                          type="number"
                          className="adm-input"
                          value={editing.unitPricePkr || 0}
                          onChange={(e) =>
                            setEditing({ ...editing, unitPricePkr: Number(e.target.value) })
                          }
                        />
                      </div>

                      <div className="adm-field">
                        <label className="adm-label">Inventory / Availability</label>
                        <select
                          className="adm-select"
                          value={editing.stockStatus}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              stockStatus: e.target.value as CmsProduct['stockStatus'],
                            })
                          }
                        >
                          <option value="in_stock">In Stock</option>
                          <option value="made_to_order">Made to Order</option>
                          <option value="low_stock">Low Stock</option>
                          <option value="out_of_stock">Out of Stock</option>
                        </select>
                      </div>

                      <div className="adm-field" style={{ justifyContent: 'flex-end' }}>
                        <label
                          className="adm-switch"
                          onClick={() => setEditing({ ...editing, featured: !editing.featured })}
                        >
                          <div className={`adm-switch-track ${editing.featured ? 'on' : ''}`}>
                            <div className="adm-switch-thumb" />
                          </div>
                          <span style={{ fontWeight: 600 }}>Featured Architectural Product</span>
                        </label>
                      </div>
                    </div>

                    <div className="adm-field">
                      <label className="adm-label">Architectural Engineering Description</label>
                      <textarea
                        className="adm-textarea"
                        rows={4}
                        value={editing.description}
                        onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                      />
                    </div>

                    {/* Applications List */}
                    <div className="adm-field">
                      <label className="adm-label">Recommended Applications ({editing.applications.length})</label>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                        <input
                          type="text"
                          className="adm-input"
                          placeholder="Add application area (e.g. Luxury Retail Boutiques)..."
                          value={newAppText}
                          onChange={(e) => setNewAppText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (newAppText.trim()) {
                                setEditing({
                                  ...editing,
                                  applications: [...editing.applications, newAppText.trim()],
                                });
                                setNewAppText('');
                              }
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          onClick={() => {
                            if (newAppText.trim()) {
                              setEditing({
                                ...editing,
                                applications: [...editing.applications, newAppText.trim()],
                              });
                              setNewAppText('');
                            }
                          }}
                        >
                          Add
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {editing.applications.map((app, i) => (
                          <span key={i} className="adm-badge adm-badge-slate" style={{ padding: '4px 8px' }}>
                            {app}
                            <button
                              type="button"
                              style={{ border: 0, background: 'transparent', cursor: 'pointer', marginLeft: 4 }}
                              onClick={() =>
                                setEditing({
                                  ...editing,
                                  applications: editing.applications.filter((_, idx) => idx !== i),
                                })
                              }
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {editorTab === 'specs' && (
                  <div className="adm-form-grid-3">
                    <div className="adm-field">
                      <label className="adm-label">Fixture Type</label>
                      <input type="text" className="adm-input" value={editing.specs.type || ''} onChange={(e) => updateSpec('type', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Wattage *</label>
                      <input type="text" required className="adm-input" value={editing.specs.wattage || ''} onChange={(e) => updateSpec('wattage', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Lumen Output / Efficacy</label>
                      <input type="text" className="adm-input" value={editing.specs.lumenOutput || ''} onChange={(e) => updateSpec('lumenOutput', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">LED Chip Brand</label>
                      <input type="text" className="adm-input" placeholder="e.g. Bridgelux / CREE / OSRAM / Philips" value={editing.specs.chipBrand || ''} onChange={(e) => updateSpec('chipBrand', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Color Temperature (CCT)</label>
                      <input type="text" className="adm-input" placeholder="e.g. 2700K / 3000K / 4000K" value={editing.specs.colorTemp || ''} onChange={(e) => updateSpec('colorTemp', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">CRI (Color Rendering Index)</label>
                      <input type="text" className="adm-input" placeholder="e.g. 95Ra" value={editing.specs.cri || ''} onChange={(e) => updateSpec('cri', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Beam Angle</label>
                      <input type="text" className="adm-input" placeholder="e.g. 15° / 24° / 36°" value={editing.specs.beamAngle || ''} onChange={(e) => updateSpec('beamAngle', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Power Factor (PF)</label>
                      <input type="text" className="adm-input" placeholder="e.g. 0.95 PF" value={editing.specs.powerFactor || ''} onChange={(e) => updateSpec('powerFactor', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Input Voltage</label>
                      <input type="text" className="adm-input" placeholder="e.g. AC85–265V / 24V DC" value={editing.specs.voltage || ''} onChange={(e) => updateSpec('voltage', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">IP Ingress Rating</label>
                      <input type="text" className="adm-input" placeholder="e.g. IP66 Weatherproof / IP20" value={editing.specs.ipRating || ''} onChange={(e) => updateSpec('ipRating', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Dimensions / Cut-Out</label>
                      <input type="text" className="adm-input" value={editing.specs.dimensions || ''} onChange={(e) => updateSpec('dimensions', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Body Material</label>
                      <input type="text" className="adm-input" value={editing.specs.material || ''} onChange={(e) => updateSpec('material', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Optical System / Reflector</label>
                      <input type="text" className="adm-input" value={editing.specs.optics || ''} onChange={(e) => updateSpec('optics', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Finish Color</label>
                      <input type="text" className="adm-input" placeholder="e.g. White & Black" value={editing.specs.finishColor || ''} onChange={(e) => updateSpec('finishColor', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Warranty</label>
                      <input type="text" className="adm-input" placeholder="e.g. 3 Years Warranty" value={editing.specs.warranty || ''} onChange={(e) => updateSpec('warranty', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Operating Lifetime</label>
                      <input type="text" className="adm-input" placeholder="≥ 50,000 Hours" value={editing.specs.lifetime || ''} onChange={(e) => updateSpec('lifetime', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Control / DMX Protocol</label>
                      <input type="text" className="adm-input" value={editing.specs.controlType || editing.specs.control || ''} onChange={(e) => updateSpec('controlType', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">LED Density (Strips)</label>
                      <input type="text" className="adm-input" placeholder="e.g. 320 LEDs/m" value={editing.specs.ledDensity || ''} onChange={(e) => updateSpec('ledDensity', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Projection Effect</label>
                      <input type="text" className="adm-input" value={editing.specs.effect || ''} onChange={(e) => updateSpec('effect', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Gobo Patterns</label>
                      <input type="text" className="adm-input" value={editing.specs.patterns || ''} onChange={(e) => updateSpec('patterns', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Projection Ratio</label>
                      <input type="text" className="adm-input" value={editing.specs.projectionRatio || ''} onChange={(e) => updateSpec('projectionRatio', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Projection Distance</label>
                      <input type="text" className="adm-input" value={editing.specs.projectionDistance || ''} onChange={(e) => updateSpec('projectionDistance', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Operating Temp</label>
                      <input type="text" className="adm-input" value={editing.specs.operatingTemp || ''} onChange={(e) => updateSpec('operatingTemp', e.target.value)} />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Output Parameter / Frequency</label>
                      <input type="text" className="adm-input" value={editing.specs.outputParam || editing.specs.frequency || ''} onChange={(e) => updateSpec('outputParam', e.target.value)} />
                    </div>
                  </div>
                )}

                {editorTab === 'media' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                    {/* Primary Image */}
                    <div className="adm-field">
                      <label className="adm-label">Primary Cover Photo</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img src={editing.image} alt="Cover" className="adm-thumb" style={{ width: 72, height: 72 }} />
                        <input
                          type="text"
                          className="adm-input"
                          value={editing.image}
                          onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                        />
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          onClick={() => setPickerTarget('primary')}
                        >
                          <ImageIcon size={14} /> Browse / Upload
                        </button>
                      </div>
                    </div>

                    {/* Gallery Images */}
                    <div className="adm-field">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label className="adm-label">Product Gallery Images ({(editing.gallery || []).length})</label>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary adm-btn-sm"
                          onClick={() => setPickerTarget('gallery')}
                        >
                          <Plus size={13} /> Add Gallery Image
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 6 }}>
                        {(editing.gallery || []).map((img, i) => (
                          <div
                            key={i}
                            style={{
                              position: 'relative',
                              border: '1px solid #cbd5e1',
                              borderRadius: 6,
                              overflow: 'hidden',
                              width: 86,
                              height: 86,
                            }}
                          >
                            <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            <button
                              type="button"
                              onClick={() =>
                                setEditing({
                                  ...editing,
                                  gallery: (editing.gallery || []).filter((_, idx) => idx !== i),
                                })
                              }
                              style={{
                                position: 'absolute',
                                top: 3,
                                right: 3,
                                backgroundColor: '#0f172a',
                                color: '#ffffff',
                                border: 0,
                                borderRadius: 4,
                                width: 20,
                                height: 20,
                                cursor: 'pointer',
                                fontSize: 12,
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Shape / Gobo Images */}
                    <div className="adm-field">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label className="adm-label">Projection / Gobo Shape Images ({(editing.shapeImages || []).length})</label>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary adm-btn-sm"
                          onClick={() => setPickerTarget('shape')}
                        >
                          <Plus size={13} /> Add Shape Image
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 6 }}>
                        {(editing.shapeImages || []).map((img, i) => (
                          <div
                            key={i}
                            style={{
                              position: 'relative',
                              border: '1px solid #cbd5e1',
                              borderRadius: 6,
                              overflow: 'hidden',
                              width: 86,
                              height: 86,
                            }}
                          >
                            <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            <button
                              type="button"
                              onClick={() =>
                                setEditing({
                                  ...editing,
                                  shapeImages: (editing.shapeImages || []).filter((_, idx) => idx !== i),
                                })
                              }
                              style={{
                                position: 'absolute',
                                top: 3,
                                right: 3,
                                backgroundColor: '#0f172a',
                                color: '#ffffff',
                                border: 0,
                                borderRadius: 4,
                                width: 20,
                                height: 20,
                                cursor: 'pointer',
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Demo Video */}
                    <div className="adm-field">
                      <label className="adm-label">Product Demo Video (MP4 / MOV)</label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="text"
                          className="adm-input"
                          placeholder="e.g. /waterV.mp4 or /KV.mp4"
                          value={editing.video || ''}
                          onChange={(e) => setEditing({ ...editing, video: e.target.value })}
                        />
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary"
                          onClick={() => setPickerTarget('video')}
                        >
                          <Film size={14} /> Select Video
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setEditing(null)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-brand" disabled={saving}>
                  <Check size={14} /> {saving ? 'Publishing...' : 'Save Luminaire'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        acceptVideo={pickerTarget === 'video'}
        onSelect={(url) => {
          if (!editing) return;
          if (pickerTarget === 'primary') {
            setEditing({ ...editing, image: url });
          } else if (pickerTarget === 'gallery') {
            setEditing({ ...editing, gallery: [...(editing.gallery || []), url] });
          } else if (pickerTarget === 'shape') {
            setEditing({ ...editing, shapeImages: [...(editing.shapeImages || []), url] });
          } else if (pickerTarget === 'video') {
            setEditing({ ...editing, video: url });
          }
        }}
      />
    </div>
  );
}

/**
 * Portfolio Case Studies / Projects CMS Module
 */
const EMPTY_PROJECT: CmsProject = {
  id: '',
  title: '',
  location: 'Lahore, Pakistan',
  category: 'Commercial',
  categorySlug: 'commercial',
  status: 'published',
  featuredOnHome: true,
  image: '/M1.jpeg',
  logo: '',
  client: '',
  year: '2025',
  imageFit: 'cover',
  youtubeUrl: '',
  challenge: '',
  approach: '',
  solution: '',
  luminairesUsed: [],
  gallery: [],
  viewsCount: 0,
  updatedAt: new Date().toISOString(),
};

export function ProjectsCmsModule({
  db,
  onMutate,
  notify,
}: {
  db: CmsDatabase;
  onMutate: (payload: any) => Promise<any>;
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [editing, setEditing] = useState<CmsProject | null>(null);
  const [pickerTarget, setPickerTarget] = useState<'hero' | 'logo' | 'gallery' | null>(null);
  const [newLumText, setNewLumText] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return db.projects.filter((pr) => {
      if (sectorFilter !== 'ALL' && pr.categorySlug !== sectorFilter) return false;
      if (search) {
        const s = search.toLowerCase();
        return (
          pr.title.toLowerCase().includes(s) ||
          pr.location.toLowerCase().includes(s) ||
          (pr.client || '').toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [db.projects, search, sectorFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await onMutate({ action: 'upsert_project', project: editing });
      setEditing(null);
      notify(`Saved case study "${editing.title}" — live portfolio updated!`);
    } catch (err: any) {
      notify(err.message || 'Failed saving project', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Portfolio Projects &amp; Case Studies CMS</h1>
          <p className="adm-page-subtitle">
            Manage turnkey project case studies, client logos, scope narratives, luminaires installed, and photo/video galleries.
          </p>
        </div>

        <div className="adm-header-actions">
          <a
            href="/projects"
            target="_blank"
            rel="noopener noreferrer"
            className="adm-btn adm-btn-secondary"
          >
            <ExternalLink size={14} /> View Live Portfolio
          </a>
          <button
            type="button"
            className="adm-btn adm-btn-brand"
            onClick={() => setEditing(JSON.parse(JSON.stringify(EMPTY_PROJECT)))}
          >
            <Plus size={14} /> Add New Project Case Study
          </button>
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
                placeholder="Search project title, client, city..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="adm-select"
              style={{ width: 'auto' }}
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
            >
              <option value="ALL">All Sectors ({db.projects.length})</option>
              {PROJECT_CATEGORY_SLUGS.map((s) => (
                <option key={s} value={s}>
                  {s.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Project Title &amp; Client</th>
                <th>Location</th>
                <th>Sector</th>
                <th style={{ textAlign: 'right' }}>Gallery / Systems</th>
                <th style={{ textAlign: 'right' }}>Views</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((pr) => (
                <tr key={pr.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <img src={pr.image} alt={pr.title} className="adm-thumb" />
                      <div>
                        <strong style={{ color: '#0f172a', display: 'block' }}>{pr.title}</strong>
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>
                          {pr.client || 'Direct Client'} ({pr.year || '2024'})
                        </span>
                      </div>
                    </div>
                  </td>
                  <td style={{ maxWidth: 220 }}>{pr.location}</td>
                  <td><span className="adm-badge adm-badge-blue">{pr.category}</span></td>
                  <td className="adm-tabular" style={{ textAlign: 'right', fontSize: 12 }}>
                    <strong>{pr.gallery.length}</strong> media • <strong>{pr.luminairesUsed.length}</strong> fixtures
                  </td>
                  <td className="adm-tabular" style={{ textAlign: 'right', fontWeight: 700 }}>
                    {pr.viewsCount}
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`adm-badge ${pr.status === 'published' ? 'adm-badge-green' : 'adm-badge-amber'}`}
                      style={{ cursor: 'pointer' }}
                      onClick={async () => {
                        const next = pr.status === 'published' ? 'draft' : 'published';
                        await onMutate({ action: 'upsert_project', project: { ...pr, status: next } });
                        notify(`"${pr.title}" marked as ${next.toUpperCase()}`);
                      }}
                    >
                      {pr.status.toUpperCase()}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary adm-btn-sm"
                        onClick={() => setEditing(JSON.parse(JSON.stringify(pr)))}
                      >
                        <Edit3 size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={async () => {
                          if (window.confirm(`Delete project "${pr.title}"?`)) {
                            await onMutate({ action: 'delete_project', id: pr.id });
                            notify(`Deleted "${pr.title}"`);
                          }
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* PROJECT CASE STUDY EDITOR MODAL */}
      {editing && (
        <div className="adm-modal-overlay" onClick={() => setEditing(null)}>
          <div className="adm-modal adm-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h3 className="adm-modal-title">
                {editing.id ? `Edit Case Study: ${editing.title}` : 'New Project Case Study'}
              </h3>
              <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" onClick={() => setEditing(null)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="adm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
                <div className="adm-form-grid-3">
                  <div className="adm-field">
                    <label className="adm-label">Project Title *</label>
                    <input
                      type="text"
                      required
                      className="adm-input"
                      value={editing.title}
                      onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Client Organization</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={editing.client || ''}
                      onChange={(e) => setEditing({ ...editing, client: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Completion Year</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={editing.year || ''}
                      onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                    />
                  </div>
                </div>

                <div className="adm-form-grid-4">
                  <div className="adm-field" style={{ gridColumn: 'span 2' }}>
                    <label className="adm-label">Location / City *</label>
                    <input
                      type="text"
                      required
                      className="adm-input"
                      value={editing.location}
                      onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                    />
                  </div>

                  <div className="adm-field">
                    <label className="adm-label">Sector Label</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={editing.category}
                      onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    />
                  </div>

                  <div className="adm-field">
                    <label className="adm-label">Filter Slug</label>
                    <select
                      className="adm-select"
                      value={editing.categorySlug}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          categorySlug: e.target.value as CmsProject['categorySlug'],
                        })
                      }
                    >
                      {PROJECT_CATEGORY_SLUGS.map((slug) => (
                        <option key={slug} value={slug}>
                          {slug}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="adm-form-grid-3">
                  <div className="adm-field">
                    <label className="adm-label">Cover Image Fit Mode</label>
                    <select
                      className="adm-select"
                      value={editing.imageFit || 'cover'}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          imageFit: e.target.value as CmsProject['imageFit'],
                        })
                      }
                    >
                      <option value="cover">Cover (Full Bleed)</option>
                      <option value="blurred">Blurred Letterbox (Portrait Friendly)</option>
                      <option value="contain">Contain</option>
                      <option value="fill">Fill</option>
                    </select>
                  </div>

                  <div className="adm-field">
                    <label className="adm-label">YouTube Video Showcase URL</label>
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="https://youtube.com/watch?v=..."
                      value={editing.youtubeUrl || ''}
                      onChange={(e) => setEditing({ ...editing, youtubeUrl: e.target.value })}
                    />
                  </div>

                  <div className="adm-field">
                    <label className="adm-label">Publish Status</label>
                    <select
                      className="adm-select"
                      value={editing.status}
                      onChange={(e) =>
                        setEditing({ ...editing, status: e.target.value as 'published' | 'draft' })
                      }
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                </div>

                {/* Hero & Client Logo Pickers */}
                <div className="adm-form-grid-2">
                  <div className="adm-field">
                    <label className="adm-label">Hero Cover Photo</label>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <img src={editing.image} alt="" className="adm-thumb" />
                      <input
                        type="text"
                        className="adm-input"
                        value={editing.image}
                        onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary"
                        onClick={() => setPickerTarget('hero')}
                      >
                        Pick
                      </button>
                    </div>
                  </div>

                  <div className="adm-field">
                    <label className="adm-label">Client Badge Logo (Optional)</label>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {editing.logo && <img src={editing.logo} alt="" className="adm-thumb" />}
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="/united-mall-logo.png"
                        value={editing.logo || ''}
                        onChange={(e) => setEditing({ ...editing, logo: e.target.value })}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary"
                        onClick={() => setPickerTarget('logo')}
                      >
                        Pick
                      </button>
                    </div>
                  </div>
                </div>

                <div className="adm-field">
                  <label className="adm-label">1. Scope of Work / Architectural Challenge</label>
                  <textarea
                    className="adm-textarea"
                    rows={3}
                    value={editing.challenge}
                    onChange={(e) => setEditing({ ...editing, challenge: e.target.value })}
                  />
                </div>

                <div className="adm-form-grid-2">
                  <div className="adm-field">
                    <label className="adm-label">2. The Lighting Approach</label>
                    <textarea
                      className="adm-textarea"
                      rows={3}
                      value={editing.approach}
                      onChange={(e) => setEditing({ ...editing, approach: e.target.value })}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">3. Turnkey Solution &amp; Result</label>
                    <textarea
                      className="adm-textarea"
                      rows={3}
                      value={editing.solution}
                      onChange={(e) => setEditing({ ...editing, solution: e.target.value })}
                    />
                  </div>
                </div>

                {/* Luminaires Used */}
                <div className="adm-field">
                  <label className="adm-label">Products / Lighting Systems Installed ({editing.luminairesUsed.length})</label>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="e.g. Track Light — 30W, 3000K, CRI 95, PF 0.95"
                      value={newLumText}
                      onChange={(e) => setNewLumText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newLumText.trim()) {
                            setEditing({
                              ...editing,
                              luminairesUsed: [...editing.luminairesUsed, newLumText.trim()],
                            });
                            setNewLumText('');
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      onClick={() => {
                        if (newLumText.trim()) {
                          setEditing({
                            ...editing,
                            luminairesUsed: [...editing.luminairesUsed, newLumText.trim()],
                          });
                          setNewLumText('');
                        }
                      }}
                    >
                      Add System
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {editing.luminairesUsed.map((lum, i) => (
                      <span key={i} className="adm-badge adm-badge-slate" style={{ padding: '4px 8px' }}>
                        {lum}
                        <button
                          type="button"
                          style={{ border: 0, background: 'transparent', cursor: 'pointer', marginLeft: 5 }}
                          onClick={() =>
                            setEditing({
                              ...editing,
                              luminairesUsed: editing.luminairesUsed.filter((_, idx) => idx !== i),
                            })
                          }
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Project Gallery */}
                <div className="adm-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="adm-label">Project Gallery Photos &amp; Videos ({editing.gallery.length})</label>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary adm-btn-sm"
                      onClick={() => setPickerTarget('gallery')}
                    >
                      <Plus size={13} /> Add Photo / MP4
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 6 }}>
                    {editing.gallery.map((url, i) => (
                      <div
                        key={i}
                        style={{
                          position: 'relative',
                          width: 86,
                          height: 86,
                          border: '1px solid #cbd5e1',
                          borderRadius: 6,
                          overflow: 'hidden',
                          backgroundColor: '#0f172a',
                        }}
                      >
                        {/\.(mp4|mov|webm)$/i.test(url) ? (
                          <video src={url} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              gallery: editing.gallery.filter((_, idx) => idx !== i),
                            })
                          }
                          style={{
                            position: 'absolute',
                            top: 3,
                            right: 3,
                            backgroundColor: '#0f172a',
                            color: '#ffffff',
                            border: 0,
                            borderRadius: 4,
                            width: 20,
                            height: 20,
                            cursor: 'pointer',
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setEditing(null)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-brand" disabled={saving}>
                  <Check size={14} /> {saving ? 'Saving...' : 'Save Case Study'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        acceptVideo={pickerTarget === 'gallery'}
        onSelect={(url) => {
          if (!editing) return;
          if (pickerTarget === 'hero') setEditing({ ...editing, image: url });
          else if (pickerTarget === 'logo') setEditing({ ...editing, logo: url });
          else if (pickerTarget === 'gallery') setEditing({ ...editing, gallery: [...editing.gallery, url] });
        }}
      />
    </div>
  );
}

