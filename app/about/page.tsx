'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useCms } from '@/context/CmsContext';

export default function AboutPage() {
  const { cms } = useCms();
  const { aboutCopy, timeline } = cms;
  return (
    <main className="page-main bg-about">
      {/* 1. Page Hero */}
      <section className="page-hero">
        <div className="page-hero-container">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-pill">{aboutCopy.heroEyebrowPill}</span>
            <span>{aboutCopy.heroEyebrowText}</span>
          </div>
          <h1 className="page-title">
            {aboutCopy.heroTitleLine1} <br />
            <span className="hero-title-italic">{aboutCopy.heroTitleItalic}</span>
          </h1>
          <p className="page-subtitle">
            {aboutCopy.heroSubtitle}
          </p>
        </div>
      </section>

      {/* 2. Visual Timeline */}
      <section className="about-timeline-section">
        <div className="home-container">
          <div className="home-section-header">
            <div className="hero-eyebrow">
              <span className="hero-eyebrow-pill">OUR JOURNEY</span>
              <span>MILESTONES & EVOLUTION</span>
            </div>
            <h2 className="home-section-title">
              Built Over <span className="hero-title-italic">Two Decades.</span>
            </h2>
          </div>

          <div className="timeline-track">
            {timeline.map((item) => (
              <div key={item.id || item.year} className="timeline-step-item">
                <div className="timeline-year-badge">{item.year}</div>
                <div className="timeline-node-dot" />
                <div className="timeline-content-box">
                  <h3 className="timeline-title">{item.title}</h3>
                  <p className="timeline-desc">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Founder / CEO Feature */}
      <section className="about-ceo-section">
        <div className="home-container">
          <div className="ceo-feature-grid">
            <div className="ceo-feature-img-wrap">
              <img src={aboutCopy.ceoImage} alt={aboutCopy.ceoName} className="ceo-feature-img" />
              <div className="ceo-feature-glow" />
            </div>

            <div className="ceo-feature-content">
              <div className="hero-eyebrow">
                <span className="hero-eyebrow-pill">LEADERSHIP VISION</span>
                <span>FOUNDER & CEO</span>
              </div>
              <h2 className="ceo-feature-heading">{aboutCopy.ceoHeading}</h2>
              <p className="ceo-feature-p">“{aboutCopy.ceoQuote1}”</p>
              <p className="ceo-feature-p">“{aboutCopy.ceoQuote2}”</p>

              <div className="ceo-author-tag">
                <strong>{aboutCopy.ceoName}</strong>
                <span>{aboutCopy.ceoTitle}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Full-Screen Mission Statement */}
      <section className="about-mission-statement-section">
        <div className="home-container">
          <div className="mission-statement-box">
            <h2 className="mission-statement-headline">
              “{aboutCopy.missionHeadlineLine1} <br />
              <span className="hero-title-italic">{aboutCopy.missionHeadlineItalic}”</span>
            </h2>
            <p className="mission-statement-desc">
              {aboutCopy.missionDescription}
            </p>
          </div>
        </div>
      </section>

    </main>
  );
}
