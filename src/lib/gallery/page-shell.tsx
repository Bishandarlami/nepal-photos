'use client';

import { SiteFooter, SiteHeader } from '../site-header';

/** Header + footer around every page except the map */
export function PageShell({
  bare,
  children
}: {
  /** the page brings its own spacing */
  bare?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div id="top" className="flex min-h-svh flex-col">
      <div className="[&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <SiteHeader />
      </div>
      <main className={bare ? 'grow' : 'grow px-6 pb-16 pt-6 md:px-10'}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
