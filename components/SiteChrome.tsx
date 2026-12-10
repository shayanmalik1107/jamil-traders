'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProjectListDrawer from '@/components/ProjectListDrawer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  if (isAdminRoute) {
    return <>{children}</>;
  }

  return (
    <>
      <Header />
      {children}
      <ProjectListDrawer />
      <Footer />
      <FloatingWhatsApp />
    </>
  );
}

