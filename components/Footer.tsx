'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Phone, Mail, MapPin, Sparkles, Instagram, Linkedin, Facebook } from 'lucide-react';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { useCms, trackSiteEvent } from '@/context/CmsContext';

export default function Footer() {
  const { cms } = useCms();
  const { settings } = cms;
  return (
    <footer className="main-site-footer bg-footer">
      {/* Top Banner CTA Strip */}
      <div className="footer-top-strip">
        <div className="footer-container">
          <div className="footer-strip-content">
            <div className="footer-strip-left">
              <span className="hero-eyebrow-pill">EST. 2002</span>
              <h3 className="footer-strip-title">
                {settings.footerCtaHeadline}
              </h3>
            </div>
            <div className="footer-strip-right">
              <Link href="/contact" className="hero-cta-btn">
                <span>START A PROJECT</span>
                <div className="hero-cta-arrow">
                  <ArrowRight size={14} />
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Body */}
      <div className="footer-body">
        <div className="footer-container">
          <div className="footer-grid">
            {/* Column 1: Brand & Philosophy */}
            <div className="footer-col footer-col-brand">
              <Link href="/" className="hero-logo footer-logo">
                <img
                  src="/logojamiltraders.png"
                  alt="Jamil Traders Logo"
                  className="hero-logo-img"
                />
              </Link>

              <p className="footer-brand-desc">
                {settings.footerBrandDescription}
              </p>

              <div className="footer-badge">
                <Sparkles size={14} style={{ color: '#C8102E' }} />
                <span>{settings.footerBadgeText}</span>
              </div>
            </div>

            {/* Column 2: Navigation Links */}
            <div className="footer-col">
              <h4 className="footer-col-title">NAVIGATION</h4>
              <ul className="footer-links">
                <li><Link href="/">Home</Link></li>
                <li><Link href="/projects">Selected Work / Projects</Link></li>
                <li><Link href="/products">Product Catalogue</Link></li>
                <li><Link href="/expertise">Lighting Expertise</Link></li>
                <li><Link href="/about">Company & Story</Link></li>
                <li><Link href="/industries">Industries & Applications</Link></li>
                <li><Link href="/contact">Start a Project / Contact</Link></li>
              </ul>
            </div>

            {/* Column 3: Expertise Areas */}
            <div className="footer-col">
              <h4 className="footer-col-title">EXPERTISE</h4>
              <ul className="footer-links">
                <li><Link href="/expertise#residential">Residential Lighting</Link></li>
                <li><Link href="/expertise#commercial">Commercial & Retail</Link></li>
                <li><Link href="/expertise#architectural">Architectural Optics</Link></li>
                <li><Link href="/expertise#landscape">Landscape & Facade</Link></li>
                <li><Link href="/expertise#electrical">Electrical Installation</Link></li>
                <li><Link href="/expertise#healthcare">Institutional & Healthcare</Link></li>
              </ul>
            </div>

            {/* Column 4: Contact & Locations */}
            <div className="footer-col">
              <h4 className="footer-col-title">CONTACT & SHOWROOMS</h4>
              <ul className="footer-contact-list">
                <li>
                  <a
                    href={settings.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-contact-link"
                    title="View showroom location on Google Maps"
                  >
                    <MapPin size={16} className="footer-contact-icon" />
                    <span>{settings.address}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={`https://wa.me/${settings.whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-contact-link"
                    title="Chat on WhatsApp"
                    onClick={() =>
                      trackSiteEvent({
                        type: 'whatsapp_click',
                        targetName: `Footer WhatsApp (${settings.phone})`,
                      })
                    }
                  >
                    <Phone size={16} className="footer-contact-icon" />
                    <span style={{ color: '#25D366', fontWeight: 600 }}>
                      {settings.phone} <WhatsAppIcon size={14} color="#25D366" style={{ display: 'inline-block', verticalAlign: 'middle', marginLeft: 3 }} />
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${settings.email}`}
                    className="footer-contact-link"
                    title={`Send an email to ${settings.email}`}
                  >
                    <Mail size={16} className="footer-contact-icon" />
                    <span>{settings.email}</span>
                  </a>
                </li>
              </ul>

              <div className="footer-socials">
                <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="footer-social-icon"><Instagram size={16} /></a>
                <a href={settings.linkedinUrl} aria-label="LinkedIn" className="footer-social-icon"><Linkedin size={16} /></a>
                <a href={settings.facebookUrl} aria-label="Facebook" className="footer-social-icon"><Facebook size={16} /></a>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="footer-bottom-bar">
            <div className="footer-bottom-left">
              <span>{settings.copyrightText}</span>
            </div>
            <div className="footer-bottom-right">
              <span>{settings.tagline}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
