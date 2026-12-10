'use client';

import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Check,
  Image as ImageIcon,
  ExternalLink,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import {
  CmsDatabase,
  HeroBanner,
  HeroCopy,
  SpotlightCollection,
  StatNumberItem,
  CertificateItem,
  CmsExpertiseArea,
  CmsIndustry,
  PartnerLogoImage,
  CmsClientDirectoryItem,
  AboutPageCopy,
  CmsTimelineItem,
  CmsTeamMember,
  CmsPrincipleItem,
} from '@/lib/cms-types';
import MediaPickerModal from './MediaPickerModal';

/**
 * 1. HOMEPAGE, HERO BANNERS, SPOTLIGHT & CERTIFICATES CMS
 */
export function HomepageCmsModule({
  db,
  onSaveSection,
  notify,
}: {
  db: CmsDatabase;
  onSaveSection: (section: keyof CmsDatabase, data: any, summary: string) => Promise<void>;
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [subTab, setSubTab] = useState<'banners' | 'copy' | 'spotlight' | 'certs'>('banners');
  const [banners, setBanners] = useState<HeroBanner[]>(db.heroBanners);
  const [heroCopy, setHeroCopy] = useState<HeroCopy>(db.heroCopy);
  const [spotlights, setSpotlights] = useState<SpotlightCollection[]>(db.spotlightCollections);
  const [stats, setStats] = useState<StatNumberItem[]>(db.statNumbers);
  const [certs, setCerts] = useState<CertificateItem[]>(db.certificates);
  const [pickerCb, setPickerCb] = useState<((url: string) => void) | null>(null);
  const [saving, setSaving] = useState(false);

  const saveCurrentTab = async () => {
    setSaving(true);
    try {
      if (subTab === 'banners') {
        await onSaveSection('heroBanners', banners, `Updated ${banners.length} Hero FramePlayer banners`);
      } else if (subTab === 'copy') {
        await onSaveSection('heroCopy', heroCopy, 'Updated Hero headline, capabilities, and CTA copy');
        await onSaveSection('statNumbers', stats, 'Updated Homepage Numbers bar');
      } else if (subTab === 'spotlight') {
        await onSaveSection('spotlightCollections', spotlights, 'Updated Homepage Product Spotlight collections');
      } else if (subTab === 'certs') {
        await onSaveSection('certificates', certs, `Updated ${certs.length} official certificates`);
      }
      notify('Homepage changes saved and live!');
    } catch (err: any) {
      notify(err.message || 'Failed saving homepage section', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Homepage, Hero FramePlayer &amp; Certifications CMS</h1>
          <p className="adm-page-subtitle">
            Control hero architectural scene slides, primary headlines, spotlight collections, key stats, and compliance certificates.
          </p>
        </div>

        <div className="adm-header-actions">
          <a href="/" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-secondary">
            <ExternalLink size={14} /> Preview Live Homepage
          </a>
          <button type="button" className="adm-btn adm-btn-brand" onClick={saveCurrentTab} disabled={saving}>
            <Check size={14} /> {saving ? 'Publishing...' : 'Save & Publish Changes'}
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div className="adm-tabs">
          <button type="button" className={`adm-tab-btn ${subTab === 'banners' ? 'active' : ''}`} onClick={() => setSubTab('banners')}>
            Hero Scene Slides ({banners.length})
          </button>
          <button type="button" className={`adm-tab-btn ${subTab === 'copy' ? 'active' : ''}`} onClick={() => setSubTab('copy')}>
            Hero Headline, Pillars &amp; Numbers
          </button>
          <button type="button" className={`adm-tab-btn ${subTab === 'spotlight' ? 'active' : ''}`} onClick={() => setSubTab('spotlight')}>
            Spotlight Collections ({spotlights.length})
          </button>
          <button type="button" className={`adm-tab-btn ${subTab === 'certs' ? 'active' : ''}`} onClick={() => setSubTab('certs')}>
            Certificates Carousel ({certs.length})
          </button>
        </div>
      </div>

      {subTab === 'banners' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="adm-btn adm-btn-secondary"
              onClick={() =>
                setBanners([
                  ...banners,
                  {
                    id: `banner-${Date.now()}`,
                    src: '/hdlogo/bannerop1.webp?v=3',
                    title: 'New Architectural Scene',
                    subtitle: 'Precision Luminaire Composition',
                    tag: 'ARCHITECTURAL',
                    alt: 'Jameel Traders Architectural Scene',
                    active: true,
                    order: banners.length + 1,
                  },
                ])
              }
            >
              <Plus size={14} /> Add Hero Slide
            </button>
          </div>

          {banners.map((b, idx) => (
            <div key={b.id} className="adm-card">
              <div className="adm-card-body">
                <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 18, alignItems: 'start' }}>
                  <div>
                    <img
                      src={b.src}
                      alt={b.alt}
                      style={{
                        width: '100%',
                        height: 115,
                        objectFit: 'cover',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        marginBottom: 8,
                      }}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary adm-btn-sm"
                      style={{ width: '100%' }}
                      onClick={() =>
                        setPickerCb(() => (url: string) => {
                          const next = [...banners];
                          next[idx] = { ...next[idx], src: url };
                          setBanners(next);
                        })
                      }
                    >
                      <ImageIcon size={13} /> Change Slide Image
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="adm-badge adm-badge-dark">SCENE 0{idx + 1}</span>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <label
                          className="adm-switch"
                          onClick={() => {
                            const next = [...banners];
                            next[idx] = { ...next[idx], active: !next[idx].active };
                            setBanners(next);
                          }}
                        >
                          <div className={`adm-switch-track ${b.active ? 'on' : ''}`}>
                            <div className="adm-switch-thumb" />
                          </div>
                          <span style={{ fontSize: 12, fontWeight: 600 }}>{b.active ? 'Active' : 'Hidden'}</span>
                        </label>

                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary adm-btn-xs"
                          disabled={idx === 0}
                          onClick={() => {
                            const next = [...banners];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            next.forEach((item, i) => (item.order = i + 1));
                            setBanners(next);
                          }}
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary adm-btn-xs"
                          disabled={idx === banners.length - 1}
                          onClick={() => {
                            const next = [...banners];
                            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                            next.forEach((item, i) => (item.order = i + 1));
                            setBanners(next);
                          }}
                        >
                          <ArrowDown size={12} />
                        </button>
                        {banners.length > 1 && (
                          <button
                            type="button"
                            className="adm-btn adm-btn-danger adm-btn-xs"
                            onClick={() => setBanners(banners.filter((_, i) => i !== idx))}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="adm-form-grid-3">
                      <div className="adm-field">
                        <label className="adm-label">Scene Title</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={b.title}
                          onChange={(e) => {
                            const next = [...banners];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setBanners(next);
                          }}
                        />
                      </div>
                      <div className="adm-field">
                        <label className="adm-label">Subtitle</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={b.subtitle}
                          onChange={(e) => {
                            const next = [...banners];
                            next[idx] = { ...next[idx], subtitle: e.target.value };
                            setBanners(next);
                          }}
                        />
                      </div>
                      <div className="adm-field">
                        <label className="adm-label">Category Tag</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={b.tag}
                          onChange={(e) => {
                            const next = [...banners];
                            next[idx] = { ...next[idx], tag: e.target.value };
                            setBanners(next);
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'copy' && (
        <div className="adm-grid-2">
          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">Hero Primary Typography &amp; CTA</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div className="adm-form-grid-3">
                <div className="adm-field">
                  <label className="adm-label">Eyebrow Pill</label>
                  <input type="text" className="adm-input" value={heroCopy.eyebrowPill} onChange={(e) => setHeroCopy({ ...heroCopy, eyebrowPill: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Eyebrow Left</label>
                  <input type="text" className="adm-input" value={heroCopy.eyebrowLeft} onChange={(e) => setHeroCopy({ ...heroCopy, eyebrowLeft: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Eyebrow Right</label>
                  <input type="text" className="adm-input" value={heroCopy.eyebrowRight} onChange={(e) => setHeroCopy({ ...heroCopy, eyebrowRight: e.target.value })} />
                </div>
              </div>

              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label">Headline Line 1</label>
                  <input type="text" className="adm-input" value={heroCopy.headlineLine1} onChange={(e) => setHeroCopy({ ...heroCopy, headlineLine1: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Headline Italic Accent</label>
                  <input type="text" className="adm-input" value={heroCopy.headlineItalic} onChange={(e) => setHeroCopy({ ...heroCopy, headlineItalic: e.target.value })} />
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label">Hero Description</label>
                <textarea className="adm-textarea" value={heroCopy.description} onChange={(e) => setHeroCopy({ ...heroCopy, description: e.target.value })} />
              </div>

              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label">Primary CTA Button Text</label>
                  <input type="text" className="adm-input" value={heroCopy.ctaLabel} onChange={(e) => setHeroCopy({ ...heroCopy, ctaLabel: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Primary CTA Link</label>
                  <input type="text" className="adm-input" value={heroCopy.ctaHref} onChange={(e) => setHeroCopy({ ...heroCopy, ctaHref: e.target.value })} />
                </div>
              </div>
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">Homepage Numbers / Authority Bar</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {stats.map((st, idx) => (
                <div key={st.id} className="adm-form-grid-2" style={{ paddingBottom: 12, borderBottom: '1px solid #f1f5f9' }}>
                  <div className="adm-field">
                    <label className="adm-label">Metric {idx + 1} Big Value</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={st.value}
                      onChange={(e) => {
                        const next = [...stats];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setStats(next);
                      }}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Metric {idx + 1} Caption</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={st.label}
                      onChange={(e) => {
                        const next = [...stats];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setStats(next);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'spotlight' && (
        <div className="adm-grid-3">
          {spotlights.map((col, idx) => (
            <div key={col.id} className="adm-card">
              <img
                src={col.image}
                alt={col.title}
                style={{ width: '100%', height: 150, objectFit: 'cover', borderBottom: '1px solid #e2e8f0' }}
              />
              <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="adm-field">
                  <label className="adm-label">Collection Tag</label>
                  <input
                    type="text"
                    className="adm-input"
                    value={col.tag}
                    onChange={(e) => {
                      const next = [...spotlights];
                      next[idx] = { ...next[idx], tag: e.target.value };
                      setSpotlights(next);
                    }}
                  />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Title</label>
                  <input
                    type="text"
                    className="adm-input"
                    value={col.title}
                    onChange={(e) => {
                      const next = [...spotlights];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setSpotlights(next);
                    }}
                  />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Description</label>
                  <textarea
                    className="adm-textarea"
                    rows={2}
                    value={col.description}
                    onChange={(e) => {
                      const next = [...spotlights];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setSpotlights(next);
                    }}
                  />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Target Link</label>
                  <input
                    type="text"
                    className="adm-input"
                    value={col.href}
                    onChange={(e) => {
                      const next = [...spotlights];
                      next[idx] = { ...next[idx], href: e.target.value };
                      setSpotlights(next);
                    }}
                  />
                </div>
                <button
                  type="button"
                  className="adm-btn adm-btn-secondary adm-btn-sm"
                  onClick={() =>
                    setPickerCb(() => (url: string) => {
                      const next = [...spotlights];
                      next[idx] = { ...next[idx], image: url };
                      setSpotlights(next);
                    })
                  }
                >
                  <ImageIcon size={13} /> Change Cover Image
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'certs' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
            <button
              type="button"
              className="adm-btn adm-btn-secondary"
              onClick={() =>
                setCerts([
                  ...certs,
                  {
                    id: `cert-${Date.now()}`,
                    image: '/cert1.png',
                    title: 'New Accreditation Certificate',
                    issuer: 'Certification Body',
                    code: 'VERIFIED',
                    description: '',
                    active: true,
                  },
                ])
              }
            >
              <Plus size={14} /> Add Certificate
            </button>
          </div>

          <div className="adm-grid-3">
            {certs.map((c, idx) => (
              <div key={c.id} className="adm-card">
                <div style={{ height: 180, backgroundColor: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 10 }}>
                  <img src={c.image} alt={c.title} style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
                </div>
                <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="adm-field">
                    <label className="adm-label">Certificate Title</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={c.title}
                      onChange={(e) => {
                        const next = [...certs];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setCerts(next);
                      }}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Issuing Organization</label>
                    <input
                      type="text"
                      className="adm-input"
                      value={c.issuer}
                      onChange={(e) => {
                        const next = [...certs];
                        next[idx] = { ...next[idx], issuer: e.target.value };
                        setCerts(next);
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary adm-btn-sm"
                      onClick={() =>
                        setPickerCb(() => (url: string) => {
                          const next = [...certs];
                          next[idx] = { ...next[idx], image: url };
                          setCerts(next);
                        })
                      }
                    >
                      <ImageIcon size={13} /> Change Scan
                    </button>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <label
                        className="adm-switch"
                        onClick={() => {
                          const next = [...certs];
                          next[idx] = { ...next[idx], active: !next[idx].active };
                          setCerts(next);
                        }}
                      >
                        <div className={`adm-switch-track ${c.active ? 'on' : ''}`}>
                          <div className="adm-switch-thumb" />
                        </div>
                      </label>
                      {certs.length > 1 && (
                        <button
                          type="button"
                          className="adm-btn adm-btn-danger adm-btn-xs"
                          onClick={() => setCerts(certs.filter((_, i) => i !== idx))}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={pickerCb !== null}
        onClose={() => setPickerCb(null)}
        acceptVideo={false}
        onSelect={(url) => {
          if (pickerCb) pickerCb(url);
          setPickerCb(null);
        }}
      />
    </div>
  );
}

/**
 * 2. LIGHTING EXPERTISE (8 DISCIPLINES) & INDUSTRIES (6 SECTORS) CMS
 */
export function ExpertiseIndustriesCmsModule({
  db,
  onSaveSection,
  notify,
}: {
  db: CmsDatabase;
  onSaveSection: (section: keyof CmsDatabase, data: any, summary: string) => Promise<void>;
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [tab, setTab] = useState<'expertise' | 'industries'>('expertise');
  const [expertise, setExpertise] = useState<CmsExpertiseArea[]>(db.expertiseAreas);
  const [industries, setIndustries] = useState<CmsIndustry[]>(db.industries);
  const [pickerCb, setPickerCb] = useState<((url: string) => void) | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (tab === 'expertise') {
        await onSaveSection('expertiseAreas', expertise, `Updated ${expertise.length} Lighting Expertise disciplines`);
      } else {
        await onSaveSection('industries', industries, `Updated ${industries.length} Industry vertical applications`);
      }
      notify('Saved and published changes!');
    } catch (e: any) {
      notify(e.message || 'Save failed', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Lighting Expertise &amp; Industry Sectors CMS</h1>
          <p className="adm-page-subtitle">
            Edit technical lighting disciplines (/expertise) and sector-specific engineering approaches (/industries).
          </p>
        </div>
        <div className="adm-header-actions">
          <a
            href={tab === 'expertise' ? '/expertise' : '/industries'}
            target="_blank"
            rel="noopener noreferrer"
            className="adm-btn adm-btn-secondary"
          >
            <ExternalLink size={14} /> View Live Page
          </a>
          <button type="button" className="adm-btn adm-btn-brand" onClick={handleSave} disabled={saving}>
            <Check size={14} /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 18, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div className="adm-tabs">
          <button type="button" className={`adm-tab-btn ${tab === 'expertise' ? 'active' : ''}`} onClick={() => setTab('expertise')}>
            Lighting Expertise Disciplines ({expertise.length})
          </button>
          <button type="button" className={`adm-tab-btn ${tab === 'industries' ? 'active' : ''}`} onClick={() => setTab('industries')}>
            Industry Sectors ({industries.length})
          </button>
        </div>

        {tab === 'expertise' ? (
          <button
            type="button"
            className="adm-btn adm-btn-secondary"
            onClick={() =>
              setExpertise([
                ...expertise,
                {
                  id: `exp-${Date.now()}`,
                  number: String(expertise.length + 1).padStart(2, '0'),
                  title: 'NEW LIGHTING DISCIPLINE',
                  subtitle: 'Precision architectural engineering.',
                  description: 'Describe technical scope and capabilities.',
                  keyFeatures: ['DIALux Simulation', 'CRI 95+ Optics'],
                  iconName: 'Building',
                  bgClass: 'bg-expertise-architectural',
                  image: '/M1.jpeg',
                  active: true,
                  showOnHome: false,
                },
              ])
            }
          >
            <Plus size={14} /> Add Discipline
          </button>
        ) : (
          <button
            type="button"
            className="adm-btn adm-btn-secondary"
            onClick={() =>
              setIndustries([
                ...industries,
                {
                  id: `ind-${Date.now()}`,
                  title: 'NEW INDUSTRY SECTOR',
                  subtitle: 'Purpose-built architectural illumination.',
                  description: '',
                  challenge: '',
                  approach: '',
                  recommendedProducts: ['COB Down Light', 'LED Wall Washer Light'],
                  image: '/un1.jpeg',
                  active: true,
                },
              ])
            }
          >
            <Plus size={14} /> Add Industry Sector
          </button>
        )}
      </div>

      {tab === 'expertise' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {expertise.map((exp, idx) => (
            <div key={exp.id} className="adm-card">
              <div className="adm-card-body">
                <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 18 }}>
                  <div>
                    <img
                      src={exp.image}
                      alt={exp.title}
                      style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 6, marginBottom: 8 }}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary adm-btn-sm"
                      style={{ width: '100%' }}
                      onClick={() =>
                        setPickerCb(() => (url: string) => {
                          const next = [...expertise];
                          next[idx] = { ...next[idx], image: url };
                          setExpertise(next);
                        })
                      }
                    >
                      <ImageIcon size={13} /> Change Image
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                    <div className="adm-form-grid-4">
                      <div className="adm-field">
                        <label className="adm-label">Number</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={exp.number}
                          onChange={(e) => {
                            const next = [...expertise];
                            next[idx] = { ...next[idx], number: e.target.value };
                            setExpertise(next);
                          }}
                        />
                      </div>
                      <div className="adm-field" style={{ gridColumn: 'span 2' }}>
                        <label className="adm-label">Discipline Title</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={exp.title}
                          onChange={(e) => {
                            const next = [...expertise];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setExpertise(next);
                          }}
                        />
                      </div>
                      <div className="adm-field">
                        <label className="adm-label">Icon</label>
                        <select
                          className="adm-select"
                          value={exp.iconName}
                          onChange={(e) => {
                            const next = [...expertise];
                            next[idx] = { ...next[idx], iconName: e.target.value };
                            setExpertise(next);
                          }}
                        >
                          {['Home', 'ShoppingBag', 'Building', 'Trees', 'Zap', 'FileText', 'Cross', 'Shield'].map((ic) => (
                            <option key={ic} value={ic}>{ic}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="adm-form-grid-2">
                      <div className="adm-field">
                        <label className="adm-label">Subtitle</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={exp.subtitle}
                          onChange={(e) => {
                            const next = [...expertise];
                            next[idx] = { ...next[idx], subtitle: e.target.value };
                            setExpertise(next);
                          }}
                        />
                      </div>
                      <div className="adm-field">
                        <label className="adm-label">Capabilities (comma separated)</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={exp.keyFeatures.join(', ')}
                          onChange={(e) => {
                            const next = [...expertise];
                            next[idx] = {
                              ...next[idx],
                              keyFeatures: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                            };
                            setExpertise(next);
                          }}
                        />
                      </div>
                    </div>

                    <div className="adm-field">
                      <label className="adm-label">Description</label>
                      <textarea
                        className="adm-textarea"
                        rows={2}
                        value={exp.description}
                        onChange={(e) => {
                          const next = [...expertise];
                          next[idx] = { ...next[idx], description: e.target.value };
                          setExpertise(next);
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', gap: 18 }}>
                        <label
                          className="adm-switch"
                          onClick={() => {
                            const next = [...expertise];
                            next[idx] = { ...next[idx], active: !next[idx].active };
                            setExpertise(next);
                          }}
                        >
                          <div className={`adm-switch-track ${exp.active ? 'on' : ''}`}>
                            <div className="adm-switch-thumb" />
                          </div>
                          <span style={{ fontSize: 12, fontWeight: 600 }}>Published</span>
                        </label>

                        <label
                          className="adm-switch"
                          onClick={() => {
                            const next = [...expertise];
                            next[idx] = { ...next[idx], showOnHome: !next[idx].showOnHome };
                            setExpertise(next);
                          }}
                        >
                          <div className={`adm-switch-track ${exp.showOnHome ? 'on' : ''}`}>
                            <div className="adm-switch-thumb" />
                          </div>
                          <span style={{ fontSize: 12, fontWeight: 600 }}>Feature on Homepage</span>
                        </label>
                      </div>

                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-xs"
                        onClick={() => setExpertise(expertise.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={12} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {industries.map((ind, idx) => (
            <div key={ind.id} className="adm-card">
              <div className="adm-card-body">
                <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 18 }}>
                  <div>
                    <img
                      src={ind.image}
                      alt={ind.title}
                      style={{ width: '100%', height: 115, objectFit: 'cover', borderRadius: 6, marginBottom: 8 }}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary adm-btn-sm"
                      style={{ width: '100%' }}
                      onClick={() =>
                        setPickerCb(() => (url: string) => {
                          const next = [...industries];
                          next[idx] = { ...next[idx], image: url };
                          setIndustries(next);
                        })
                      }
                    >
                      <ImageIcon size={13} /> Change Image
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="adm-form-grid-2">
                      <div className="adm-field">
                        <label className="adm-label">Industry Title</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={ind.title}
                          onChange={(e) => {
                            const next = [...industries];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setIndustries(next);
                          }}
                        />
                      </div>
                      <div className="adm-field">
                        <label className="adm-label">Subtitle</label>
                        <input
                          type="text"
                          className="adm-input"
                          value={ind.subtitle}
                          onChange={(e) => {
                            const next = [...industries];
                            next[idx] = { ...next[idx], subtitle: e.target.value };
                            setIndustries(next);
                          }}
                        />
                      </div>
                    </div>

                    <div className="adm-form-grid-2">
                      <div className="adm-field">
                        <label className="adm-label">The Lighting Challenge</label>
                        <textarea
                          className="adm-textarea"
                          rows={2}
                          value={ind.challenge}
                          onChange={(e) => {
                            const next = [...industries];
                            next[idx] = { ...next[idx], challenge: e.target.value };
                            setIndustries(next);
                          }}
                        />
                      </div>
                      <div className="adm-field">
                        <label className="adm-label">Our Optical Approach</label>
                        <textarea
                          className="adm-textarea"
                          rows={2}
                          value={ind.approach}
                          onChange={(e) => {
                            const next = [...industries];
                            next[idx] = { ...next[idx], approach: e.target.value };
                            setIndustries(next);
                          }}
                        />
                      </div>
                    </div>

                    <div className="adm-field">
                      <label className="adm-label">Recommended Luminaire Systems (comma separated)</label>
                      <input
                        type="text"
                        className="adm-input"
                        value={ind.recommendedProducts.join(', ')}
                        onChange={(e) => {
                          const next = [...industries];
                          next[idx] = {
                            ...next[idx],
                            recommendedProducts: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                          };
                          setIndustries(next);
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label
                        className="adm-switch"
                        onClick={() => {
                          const next = [...industries];
                          next[idx] = { ...next[idx], active: !next[idx].active };
                          setIndustries(next);
                        }}
                      >
                        <div className={`adm-switch-track ${ind.active ? 'on' : ''}`}>
                          <div className="adm-switch-thumb" />
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 600 }}>Published</span>
                      </label>

                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-xs"
                        onClick={() => setIndustries(industries.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={12} /> Remove Sector
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <MediaPickerModal
        isOpen={pickerCb !== null}
        onClose={() => setPickerCb(null)}
        acceptVideo={false}
        onSelect={(url) => {
          if (pickerCb) pickerCb(url);
          setPickerCb(null);
        }}
      />
    </div>
  );
}

/**
 * 3. COMPANY STORY, LEADERSHIP, TIMELINE & CLIENT LOGOS CMS
 */
export function CompanyClientsCmsModule({
  db,
  onSaveSection,
  notify,
}: {
  db: CmsDatabase;
  onSaveSection: (section: keyof CmsDatabase, data: any, summary: string) => Promise<void>;
  notify: (msg: string, isErr?: boolean) => void;
}) {
  const [tab, setTab] = useState<'logos' | 'clients' | 'about' | 'team'>('logos');
  const [logos, setLogos] = useState<PartnerLogoImage[]>(db.partnerLogos);
  const [clients, setClients] = useState<CmsClientDirectoryItem[]>(db.clientDirectory);
  const [about, setAbout] = useState<AboutPageCopy>(db.aboutCopy);
  const [timeline, setTimeline] = useState<CmsTimelineItem[]>(db.timeline);
  const [team, setTeam] = useState<CmsTeamMember[]>(db.teamMembers);
  const [principles, setPrinciples] = useState<CmsPrincipleItem[]>(db.principles);
  const [pickerCb, setPickerCb] = useState<((url: string) => void) | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (tab === 'logos') {
        await onSaveSection('partnerLogos', logos, `Updated ${logos.length} Homepage partner logos`);
      } else if (tab === 'clients') {
        await onSaveSection('clientDirectory', clients, `Updated ${clients.length} Client Directory records`);
      } else if (tab === 'about') {
        await onSaveSection('aboutCopy', about, 'Updated About Story, CEO Vision, and Mission copy');
        await onSaveSection('timeline', timeline, 'Updated Company Timeline milestones');
      } else if (tab === 'team') {
        await onSaveSection('teamMembers', team, 'Updated Leadership Team directory');
        await onSaveSection('principles', principles, 'Updated Core Optical Principles');
      }
      notify('Company & Client updates saved!');
    } catch (e: any) {
      notify(e.message || 'Save failed', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Company Story, Leadership &amp; Client Partners CMS</h1>
          <p className="adm-page-subtitle">
            Manage the 30+ partner logos carousel, client roster, /about story, 2002–Today milestones, CEO message, and leadership team.
          </p>
        </div>
        <div className="adm-header-actions">
          <a href="/about" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-secondary">
            <ExternalLink size={14} /> View Live About Page
          </a>
          <button type="button" className="adm-btn adm-btn-brand" onClick={handleSave} disabled={saving}>
            <Check size={14} /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div className="adm-tabs">
          <button type="button" className={`adm-tab-btn ${tab === 'logos' ? 'active' : ''}`} onClick={() => setTab('logos')}>
            Partner Logos Carousel ({logos.length})
          </button>
          <button type="button" className={`adm-tab-btn ${tab === 'clients' ? 'active' : ''}`} onClick={() => setTab('clients')}>
            Named Client Directory ({clients.length})
          </button>
          <button type="button" className={`adm-tab-btn ${tab === 'about' ? 'active' : ''}`} onClick={() => setTab('about')}>
            About Story, CEO &amp; Timeline
          </button>
          <button type="button" className={`adm-tab-btn ${tab === 'team' ? 'active' : ''}`} onClick={() => setTab('team')}>
            Team &amp; Core Principles
          </button>
        </div>
      </div>

      {tab === 'logos' && (
        <div className="adm-card">
          <div className="adm-card-header">
            <div>
              <h3 className="adm-card-title">Homepage Trusted Client Logos Carousel</h3>
              <p className="adm-card-sub">Upload or toggle partner brand logos displayed directly below the Homepage Hero</p>
            </div>
            <button
              type="button"
              className="adm-btn adm-btn-secondary adm-btn-sm"
              onClick={() =>
                setPickerCb(() => (url: string) => {
                  setLogos([
                    {
                      id: `plogo-${Date.now()}`,
                      src: url,
                      alt: `Client Partner ${logos.length + 1}`,
                      active: true,
                    },
                    ...logos,
                  ]);
                })
              }
            >
              <Plus size={13} /> Upload / Add Client Logo
            </button>
          </div>
          <div className="adm-card-body">
            <div className="adm-media-grid">
              {logos.map((lg, idx) => (
                <div key={lg.id} className="adm-media-card" style={{ opacity: lg.active ? 1 : 0.45 }}>
                  <div className="adm-media-preview" style={{ height: 90, backgroundColor: '#f8fafc', padding: 12 }}>
                    <img src={lg.src} alt={lg.alt} style={{ objectFit: 'contain' }} />
                  </div>
                  <div className="adm-media-meta">
                    <input
                      type="text"
                      className="adm-input"
                      style={{ padding: '4px 7px', fontSize: 11.5 }}
                      value={lg.alt}
                      onChange={(e) => {
                        const next = [...logos];
                        next[idx] = { ...next[idx], alt: e.target.value };
                        setLogos(next);
                      }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                      <label
                        className="adm-switch"
                        onClick={() => {
                          const next = [...logos];
                          next[idx] = { ...next[idx], active: !next[idx].active };
                          setLogos(next);
                        }}
                      >
                        <div className={`adm-switch-track ${lg.active ? 'on' : ''}`}>
                          <div className="adm-switch-thumb" />
                        </div>
                      </label>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-xs"
                        onClick={() => setLogos(logos.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'clients' && (
        <div className="adm-card">
          <div className="adm-card-header">
            <h3 className="adm-card-title">Landmark Clients Roster</h3>
            <button
              type="button"
              className="adm-btn adm-btn-secondary adm-btn-sm"
              onClick={() =>
                setClients([
                  {
                    id: `client-${Date.now()}`,
                    name: 'New Enterprise Client',
                    category: 'Commercial',
                    location: 'Lahore',
                    highlight: 'Turnkey Architectural Lighting',
                    active: true,
                  },
                  ...clients,
                ])
              }
            >
              <Plus size={13} /> Add Client Record
            </button>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Client Name</th>
                  <th>Industry Sector</th>
                  <th>Project Highlight</th>
                  <th>Location</th>
                  <th>Remove</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c, idx) => (
                  <tr key={c.id}>
                    <td>
                      <input
                        type="text"
                        className="adm-input"
                        value={c.name}
                        onChange={(e) => {
                          const next = [...clients];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setClients(next);
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="adm-input"
                        value={c.category}
                        onChange={(e) => {
                          const next = [...clients];
                          next[idx] = { ...next[idx], category: e.target.value };
                          setClients(next);
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="adm-input"
                        value={c.highlight || ''}
                        onChange={(e) => {
                          const next = [...clients];
                          next[idx] = { ...next[idx], highlight: e.target.value };
                          setClients(next);
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="adm-input"
                        value={c.location || ''}
                        onChange={(e) => {
                          const next = [...clients];
                          next[idx] = { ...next[idx], location: e.target.value };
                          setClients(next);
                        }}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-xs"
                        onClick={() => setClients(clients.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'about' && (
        <div className="adm-grid-2">
          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">About Hero, CEO Feature &amp; Mission Statement</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label">Hero Title Line 1</label>
                  <input type="text" className="adm-input" value={about.heroTitleLine1} onChange={(e) => setAbout({ ...about, heroTitleLine1: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Hero Italic Accent</label>
                  <input type="text" className="adm-input" value={about.heroTitleItalic} onChange={(e) => setAbout({ ...about, heroTitleItalic: e.target.value })} />
                </div>
              </div>
              <div className="adm-field">
                <label className="adm-label">Hero Subtitle</label>
                <textarea className="adm-textarea" rows={2} value={about.heroSubtitle} onChange={(e) => setAbout({ ...about, heroSubtitle: e.target.value })} />
              </div>

              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label">CEO Name</label>
                  <input type="text" className="adm-input" value={about.ceoName} onChange={(e) => setAbout({ ...about, ceoName: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">CEO Portrait</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input type="text" className="adm-input" value={about.ceoImage} onChange={(e) => setAbout({ ...about, ceoImage: e.target.value })} />
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary adm-btn-sm"
                      onClick={() => setPickerCb(() => (url: string) => setAbout({ ...about, ceoImage: url }))}
                    >
                      Pick
                    </button>
                  </div>
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label">CEO Message Paragraph 1</label>
                <textarea className="adm-textarea" rows={2} value={about.ceoQuote1} onChange={(e) => setAbout({ ...about, ceoQuote1: e.target.value })} />
              </div>
              <div className="adm-field">
                <label className="adm-label">CEO Message Paragraph 2</label>
                <textarea className="adm-textarea" rows={3} value={about.ceoQuote2} onChange={(e) => setAbout({ ...about, ceoQuote2: e.target.value })} />
              </div>
              <div className="adm-field">
                <label className="adm-label">Mission Description</label>
                <textarea className="adm-textarea" rows={2} value={about.missionDescription} onChange={(e) => setAbout({ ...about, missionDescription: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">Company Milestones Timeline</h3>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-xs"
                onClick={() =>
                  setTimeline([
                    ...timeline,
                    { id: `tl-${Date.now()}`, year: '2026', title: 'NEW MILESTONE', description: '' },
                  ])
                }
              >
                <Plus size={12} /> Add Milestone
              </button>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {timeline.map((tl, idx) => (
                <div key={tl.id} style={{ padding: 12, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6 }}>
                  <div style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
                    <input
                      type="text"
                      className="adm-input"
                      style={{ width: 95, fontWeight: 700 }}
                      value={tl.year}
                      onChange={(e) => {
                        const next = [...timeline];
                        next[idx] = { ...next[idx], year: e.target.value };
                        setTimeline(next);
                      }}
                    />
                    <input
                      type="text"
                      className="adm-input"
                      value={tl.title}
                      onChange={(e) => {
                        const next = [...timeline];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setTimeline(next);
                      }}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn-danger adm-btn-xs"
                      onClick={() => setTimeline(timeline.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <textarea
                    className="adm-textarea"
                    rows={2}
                    value={tl.description}
                    onChange={(e) => {
                      const next = [...timeline];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setTimeline(next);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'team' && (
        <div className="adm-grid-2">
          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">Leadership &amp; Engineering Team</h3>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-xs"
                onClick={() =>
                  setTeam([
                    ...team,
                    { id: `team-${Date.now()}`, name: 'Team Member', role: 'Lighting Engineer', experience: '', image: '/ceo.png', active: true },
                  ])
                }
              >
                <Plus size={12} /> Add Member
              </button>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {team.map((m, idx) => (
                <div key={m.id} style={{ display: 'flex', gap: 12, padding: 10, border: '1px solid #e2e8f0', borderRadius: 6 }}>
                  <img src={m.image} alt={m.name} className="adm-thumb" style={{ width: 56, height: 56 }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className="adm-form-grid-2">
                      <input
                        type="text"
                        className="adm-input"
                        value={m.name}
                        onChange={(e) => {
                          const next = [...team];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setTeam(next);
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        value={m.role}
                        onChange={(e) => {
                          const next = [...team];
                          next[idx] = { ...next[idx], role: e.target.value };
                          setTeam(next);
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        className="adm-input"
                        value={m.experience}
                        onChange={(e) => {
                          const next = [...team];
                          next[idx] = { ...next[idx], experience: e.target.value };
                          setTeam(next);
                        }}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary adm-btn-xs"
                        onClick={() =>
                          setPickerCb(() => (url: string) => {
                            const next = [...team];
                            next[idx] = { ...next[idx], image: url };
                            setTeam(next);
                          })
                        }
                      >
                        Photo
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-xs"
                        onClick={() => setTeam(team.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-header">
              <h3 className="adm-card-title">Core Architectural Principles</h3>
            </div>
            <div className="adm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {principles.map((p, idx) => (
                <div key={p.id} style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 6 }}>
                  <div className="adm-form-grid-2" style={{ marginBottom: 6 }}>
                    <input
                      type="text"
                      className="adm-input"
                      value={p.title}
                      onChange={(e) => {
                        const next = [...principles];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setPrinciples(next);
                      }}
                    />
                    <input
                      type="text"
                      className="adm-input"
                      value={p.subtitle}
                      onChange={(e) => {
                        const next = [...principles];
                        next[idx] = { ...next[idx], subtitle: e.target.value };
                        setPrinciples(next);
                      }}
                    />
                  </div>
                  <textarea
                    className="adm-textarea"
                    rows={2}
                    value={p.description}
                    onChange={(e) => {
                      const next = [...principles];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setPrinciples(next);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={pickerCb !== null}
        onClose={() => setPickerCb(null)}
        acceptVideo={false}
        onSelect={(url) => {
          if (pickerCb) pickerCb(url);
          setPickerCb(null);
        }}
      />
    </div>
  );
}

