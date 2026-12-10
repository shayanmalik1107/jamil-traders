'use client';

import React, { useState } from 'react';
import { DailyAnalyticsSnapshot } from '@/lib/cms-types';

/**
 * 100% Plain Solid-Color Multi-Series Bar + Line Chart (Zero Gradients)
 */
export function SolidTrafficChart({
  data,
  metric = 'traffic',
}: {
  data: DailyAnalyticsSnapshot[];
  metric?: 'traffic' | 'engagement' | 'conversions';
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
        No analytics snapshots recorded for this range.
      </div>
    );
  }

  const width = 820;
  const height = 250;
  const padLeft = 46;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const primarySeries = data.map((d) =>
    metric === 'traffic'
      ? d.pageViews
      : metric === 'engagement'
      ? d.productViews + d.projectViews
      : d.quotes + d.inquiries
  );

  const secondarySeries = data.map((d) =>
    metric === 'traffic'
      ? d.visitors
      : metric === 'engagement'
      ? d.listAdditions + d.whatsappClicks
      : d.whatsappClicks
  );

  const maxVal = Math.max(10, ...primarySeries, ...secondarySeries);
  const stepX = innerW / data.length;
  const barW = Math.max(4, Math.min(22, stepX * 0.56));

  const primaryColor =
    metric === 'traffic' ? '#1d4ed8' : metric === 'engagement' ? '#0f172a' : '#c8102e';
  const secondaryColor =
    metric === 'traffic' ? '#0f172a' : metric === 'engagement' ? '#c8102e' : '#047857';

  const primaryLabel =
    metric === 'traffic'
      ? 'Page Views'
      : metric === 'engagement'
      ? 'Product & Project Views'
      : 'Quotes & Inquiries';
  const secondaryLabel =
    metric === 'traffic'
      ? 'Unique Visitors'
      : metric === 'engagement'
      ? 'List Adds + WhatsApp'
      : 'WhatsApp Clicks';

  const linePoints = secondarySeries
    .map((val, idx) => {
      const x = padLeft + idx * stepX + stepX / 2;
      const y = padTop + innerH - (val / maxVal) * innerH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    val: Math.round(maxVal * t),
    y: padTop + innerH - t * innerH,
  }));

  const activePoint = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div>
      {/* Legend + Hover Readout */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', fontSize: '12px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: '#334155' }}>
            <span style={{ width: 11, height: 11, borderRadius: 2, backgroundColor: primaryColor, display: 'inline-block' }} />
            {primaryLabel}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: '#334155' }}>
            <span style={{ width: 11, height: 3, backgroundColor: secondaryColor, display: 'inline-block' }} />
            {secondaryLabel}
          </span>
        </div>

        {activePoint ? (
          <div
            className="adm-tabular"
            style={{
              backgroundColor: '#0f172a',
              color: '#ffffff',
              padding: '5px 12px',
              borderRadius: '5px',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <strong style={{ color: '#cbd5e1' }}>{activePoint.date}</strong>
            <span>Views: <strong>{activePoint.pageViews.toLocaleString()}</strong></span>
            <span>Visitors: <strong>{activePoint.visitors.toLocaleString()}</strong></span>
            <span>Spec Views: <strong>{activePoint.productViews + activePoint.projectViews}</strong></span>
            <span>Leads/Quotes: <strong>{activePoint.inquiries + activePoint.quotes}</strong></span>
          </div>
        ) : (
          <span style={{ fontSize: '12px', color: '#64748b' }}>
            Hover over any day bar to inspect exact daily metrics
          </span>
        )}
      </div>

      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: 'auto', minWidth: '540px', display: 'block' }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal Solid Grid Lines */}
          {yTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="#64748b"
              >
                {tick.val}
              </text>
            </g>
          ))}

          {/* Solid Bars */}
          {primarySeries.map((val, idx) => {
            const barH = Math.max(2, (val / maxVal) * innerH);
            const x = padLeft + idx * stepX + (stepX - barW) / 2;
            const y = padTop + innerH - barH;
            const isHovered = hoverIdx === idx;
            return (
              <g key={data[idx].date}>
                {/* Invisible full-height hover column */}
                <rect
                  x={padLeft + idx * stepX}
                  y={padTop}
                  width={stepX}
                  height={innerH}
                  fill={isHovered ? '#f1f5f9' : 'transparent'}
                  onMouseEnter={() => setHoverIdx(idx)}
                  style={{ cursor: 'pointer' }}
                />
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="2"
                  fill={isHovered ? '#c8102e' : primaryColor}
                  onMouseEnter={() => setHoverIdx(idx)}
                  style={{ cursor: 'pointer' }}
                />
              </g>
            );
          })}

          {/* Secondary Solid Polyline */}
          {secondarySeries.length > 1 && (
            <polyline
              fill="none"
              stroke={secondaryColor}
              strokeWidth="2.2"
              points={linePoints}
              pointerEvents="none"
            />
          )}

          {/* Secondary Dots */}
          {secondarySeries.map((val, idx) => {
            const cx = padLeft + idx * stepX + stepX / 2;
            const cy = padTop + innerH - (val / maxVal) * innerH;
            if (data.length > 35 && idx % 3 !== 0 && hoverIdx !== idx) return null;
            return (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={hoverIdx === idx ? 4.5 : 2.6}
                fill="#ffffff"
                stroke={secondaryColor}
                strokeWidth="2"
                pointerEvents="none"
              />
            );
          })}

          {/* X-Axis Labels */}
          {data.map((d, idx) => {
            const interval = Math.max(1, Math.ceil(data.length / 8));
            if (idx % interval !== 0 && idx !== data.length - 1) return null;
            const x = padLeft + idx * stepX + stepX / 2;
            return (
              <text
                key={d.date}
                x={x}
                y={height - 10}
                textAnchor="middle"
                fontSize="10.5"
                fill="#64748b"
              >
                {d.date.slice(5)}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/**
 * 100% Solid Segmented Donut Ring Chart (Zero Gradients)
 */
export function SolidDonutChart({
  segments,
  centerValue,
  centerLabel,
}: {
  segments: { label: string; value: number; color: string }[];
  centerValue: string;
  centerLabel: string;
}) {
  const rawTotal = segments.reduce((acc, s) => acc + s.value, 0);
  const total = Math.max(1, rawTotal);
  const size = 148;
  const stroke = 20;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={stroke}
          />
          {segments.map((seg) => {
            if (seg.value <= 0) return null;
            const frac = seg.value / total;
            const dash = frac * circumference;
            const offset = -cumulativeFraction * circumference;
            cumulativeFraction += frac;
            return (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
          })}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <span className="adm-tabular" style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a', lineHeight: 1.1 }}>
            {centerValue}
          </span>
          <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 600, marginTop: 2 }}>
            {centerLabel}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: '150px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {segments.map((seg) => {
          const pct = rawTotal > 0 ? ((seg.value / rawTotal) * 100).toFixed(1) : '0.0';
          return (
            <div
              key={seg.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '12.5px',
                gap: '8px',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#334155', fontWeight: 500 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 2,
                    backgroundColor: seg.color,
                    flexShrink: 0,
                  }}
                />
                {seg.label}
              </span>
              <span className="adm-tabular" style={{ fontWeight: 700, color: '#0f172a' }}>
                {seg.value.toLocaleString()} <span style={{ color: '#64748b', fontWeight: 500 }}>({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Solid Horizontal Conversion Funnel
 */
export function SolidConversionFunnel({
  steps,
}: {
  steps: { label: string; count: number; color: string; sub?: string }[];
}) {
  const max = Math.max(1, steps[0]?.count || 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {steps.map((step, idx) => {
        const pctOfTop = Math.min(100, (step.count / max) * 100);
        const prevCount = idx > 0 ? steps[idx - 1].count : step.count;
        const stepConv = prevCount > 0 ? ((step.count / prevCount) * 100).toFixed(1) : '0.0';
        return (
          <div key={step.label}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '4px',
                fontSize: '12.5px',
              }}
            >
              <div>
                <strong style={{ color: '#0f172a' }}>
                  {idx + 1}. {step.label}
                </strong>
                {step.sub && (
                  <span style={{ color: '#64748b', marginLeft: 8, fontSize: '11.5px' }}>
                    {step.sub}
                  </span>
                )}
              </div>
              <div className="adm-tabular" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <strong style={{ color: '#0f172a' }}>{step.count.toLocaleString()}</strong>
                {idx > 0 && (
                  <span className="adm-badge adm-badge-slate">{stepConv}% step</span>
                )}
              </div>
            </div>
            <div className="adm-bar-track" style={{ height: '10px' }}>
              <div
                className="adm-bar-fill"
                style={{
                  width: `${Math.max(3, pctOfTop)}%`,
                  backgroundColor: step.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

