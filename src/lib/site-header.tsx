'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { contactLinks, site } from '@/data/site';
import type { Theme } from './theme';

const NAV = [
  ['/', 'Home'],
  ['/explore', 'Explore'],
  ['/archive', 'Archive'],
  ['/about', 'About']
] as const;

export function SiteHeader({
  theme,
  onToggleTheme
}: {
  theme: Theme;
  onToggleTheme: () => void;
}) {
  const path = usePathname();
  return (
    <header className="pointer-events-none relative z-30 border-b border-line">
      {/* phones: name and theme on top, the four links on their own row */}
      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-x-3 px-5 pt-3 md:flex-nowrap md:gap-x-7 md:px-10 md:py-5">
        <Link
          href="/"
          className="pointer-events-auto whitespace-nowrap font-serif text-xl leading-none transition-opacity hover:opacity-[0.65] md:text-2xl"
        >
          {site.name}
        </Link>

        <nav className="pointer-events-auto order-last mt-2 grid w-full grid-cols-4 border-t border-line text-sm md:order-none md:ml-auto md:mt-0 md:flex md:w-auto md:gap-3 md:border-0 md:text-[15px]">
          {NAV.map(([href, text]) => {
            const current = (path.replace(/\/$/, '') || '/') === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? 'page' : undefined}
                className={`flex min-h-[44px] items-center justify-center border-b-2 px-3 py-2.5 md:block md:min-h-0 ${current ? 'border-accent font-semibold text-accent' : 'border-transparent text-muted hover:text-ink'}`}
              >
                {text}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={onToggleTheme}
          className="pointer-events-auto flex h-10 items-center gap-2 rounded-sm border border-line px-3.5 py-2 hover:border-accent"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          <span aria-hidden>{theme === 'dark' ? '☀' : '☾'}</span>
          <span className="font-mono text-xs uppercase tracking-wider">
            {theme === 'dark' ? 'Light' : 'Dark'}
          </span>
        </button>
      </div>
    </header>
  );
}

/**
 * The same footer on every page. The map passes a hint and gets a slim bar.
 */
export function SiteFooter({ hint }: { hint?: React.ReactNode }) {
  const links = contactLinks.map(([text, href]) => (
    <a
      key={text}
      href={href}
      target="_blank"
      rel="noreferrer"
      className="pointer-events-auto hover:text-ink"
    >
      {text}
    </a>
  ));
  const owner = `© ${new Date().getFullYear()} ${site.name}`;

  if (hint !== undefined) {
    return (
      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted">
        <div>{hint}</div>
        <div className="ml-auto flex items-center gap-3 sm:gap-4">
          {links}
          <span>{owner}</span>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-5 max-md:flex-col max-md:items-start max-md:pb-8 font-mono text-xs uppercase tracking-widest text-muted md:px-10">
        <span>{owner}</span>
        <span>{site.tagline}</span>
        <div className="flex flex-wrap gap-5 max-md:[&>a]:py-2">
          {links}
          <a href="#top" className="hover:text-ink">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
