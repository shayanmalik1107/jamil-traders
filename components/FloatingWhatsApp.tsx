'use client';

import React from 'react';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { useCms, trackSiteEvent } from '@/context/CmsContext';

export default function FloatingWhatsApp() {
  const { cms } = useCms();
  const { settings } = cms;

  if (!settings.showFloatingWhatsapp) return null;

  const whatsappUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
    settings.whatsappDefaultMessage
  )}`;

  return (
    <aside aria-label="WhatsApp quick chat" className="floating-whatsapp-wrapper">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="floating-whatsapp-btn"
        aria-label="Chat with Jameel Traders on WhatsApp"
        title="Chat with Jameel Traders on WhatsApp"
        onClick={() =>
          trackSiteEvent({
            type: 'whatsapp_click',
            targetName: `Floating WhatsApp (${settings.phone})`,
          })
        }
      >
        <span className="floating-whatsapp-pulse" aria-hidden="true" />
        <WhatsAppIcon size={30} color="#ffffff" />
        <span className="floating-whatsapp-tooltip" role="tooltip">Chat on WhatsApp</span>
      </a>
    </aside>
  );
}
