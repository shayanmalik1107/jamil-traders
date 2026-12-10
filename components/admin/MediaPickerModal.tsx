'use client';

import React, { useState, useEffect } from 'react';
import { X, Upload, Search, Check, Film, Image as ImageIcon } from 'lucide-react';
import { MediaAssetItem } from '@/app/api/cms/media/route';

interface MediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
  title?: string;
  acceptVideo?: boolean;
}

export default function MediaPickerModal({
  isOpen,
  onClose,
  onSelect,
  title = 'Select or Upload Media Asset',
  acceptVideo = true,
}: MediaPickerModalProps) {
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'image' | 'video'>('all');
  const [customUrl, setCustomUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadAssets = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/cms/media');
      const data = await res.json();
      if (data.assets) setAssets(data.assets);
    } catch {
      setError('Failed to load media library');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadAssets();
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/cms/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Upload failed');
      }
      onSelect(data.url);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Upload error');
    } finally {
      setUploading(false);
    }
  };

  const filtered = assets.filter((a) => {
    if (!acceptVideo && a.type === 'video') return false;
    if (filterType === 'image' && a.type !== 'image' && a.type !== 'vector') return false;
    if (filterType === 'video' && a.type !== 'video') return false;
    if (search && !a.name.toLowerCase().includes(search.toLowerCase()) && !a.url.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div className="adm-modal-overlay" onClick={onClose} style={{ zIndex: 150 }}>
      <div className="adm-modal adm-modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="adm-modal-header">
          <h3 className="adm-modal-title">{title}</h3>
          <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="adm-toolbar">
          <div className="adm-toolbar-left">
            <div className="adm-search-box">
              <Search size={14} className="adm-search-icon" />
              <input
                type="text"
                className="adm-input"
                placeholder="Search public files..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="adm-tabs">
              <button
                type="button"
                className={`adm-tab-btn ${filterType === 'all' ? 'active' : ''}`}
                onClick={() => setFilterType('all')}
              >
                All ({assets.length})
              </button>
              <button
                type="button"
                className={`adm-tab-btn ${filterType === 'image' ? 'active' : ''}`}
                onClick={() => setFilterType('image')}
              >
                <ImageIcon size={13} /> Images
              </button>
              {acceptVideo && (
                <button
                  type="button"
                  className={`adm-tab-btn ${filterType === 'video' ? 'active' : ''}`}
                  onClick={() => setFilterType('video')}
                >
                  <Film size={13} /> Videos
                </button>
              )}
            </div>
          </div>

          <div className="adm-toolbar-right">
            <label className="adm-btn adm-btn-brand" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
              <Upload size={14} />
              <span>{uploading ? 'Uploading...' : 'Upload New File'}</span>
              <input
                type="file"
                accept={acceptVideo ? 'image/*,video/*' : 'image/*'}
                onChange={handleUpload}
                style={{ display: 'none' }}
                disabled={uploading}
              />
            </label>
          </div>
        </div>

        <div className="adm-modal-body">
          {error && (
            <div
              style={{
                padding: '10px 14px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                borderRadius: '6px',
                marginBottom: '14px',
                fontSize: '12.5px',
              }}
            >
              {error}
            </div>
          )}

          {/* Direct External URL Entry */}
          <div
            style={{
              display: 'flex',
              gap: '8px',
              marginBottom: '16px',
              padding: '10px 12px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              alignItems: 'center',
            }}
          >
            <input
              type="text"
              className="adm-input"
              placeholder="Or paste external image/video path or URL (e.g. /water2.jpeg or https://...)"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
            />
            <button
              type="button"
              className="adm-btn adm-btn-primary"
              disabled={!customUrl.trim()}
              onClick={() => {
                onSelect(customUrl.trim());
                onClose();
              }}
            >
              <Check size={14} /> Use URL
            </button>
          </div>

          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
              Scanning /public media library...
            </div>
          ) : (
            <div className="adm-media-grid">
              {filtered.map((item) => (
                <div
                  key={item.url}
                  className="adm-media-card"
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    onSelect(item.url);
                    onClose();
                  }}
                >
                  <div className="adm-media-preview">
                    {item.type === 'video' ? (
                      <video src={item.url} muted preload="metadata" />
                    ) : (
                      <img src={item.url} alt={item.name} loading="lazy" />
                    )}
                  </div>
                  <div className="adm-media-meta">
                    <div className="adm-media-name" title={item.url}>
                      {item.name}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b' }}>
                      <span>{item.folder}</span>
                      <span>{(item.sizeBytes / 1024).toFixed(0)} KB</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

