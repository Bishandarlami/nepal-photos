'use client';

import { SiteFooter, SiteHeader } from '../site-header';
import { useTheme } from '../theme';

/** Header + footer around every page except the map */
export function PageShell({
  subtitle,
  view,
  children
}: {
  subtitle?: string;
  view?: 'grid';
  children: React.ReactNode;
}) {
  const { theme, toggle } = useTheme();

  return (
    <div className="flex min-h-svh flex-col">
      <div className="[&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <SiteHeader
          theme={theme}
          onToggleTheme={toggle}
          subtitle={subtitle}
          view={view}
        />
      </div>
      <main className="grow px-5 pb-16 sm:px-8">{children}</main>
      <div className="px-5 py-4 sm:px-8">
        <SiteFooter />
      </div>
    </div>
  );
}
