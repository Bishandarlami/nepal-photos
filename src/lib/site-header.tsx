'use client';

import Link from 'next/link';
import { contactLinks, site } from '@/data/site';
import type { Theme } from './theme';

const iconButton =
  'grid size-7 place-items-center border sm:size-8 border-ink/10 bg-ink/5 hover:bg-ink/15';

export function SiteHeader({
  theme,
  onToggleTheme,
  subtitle = `${site.tagline} • 28.3949° N, 84.1240° E`,
  view,
  onReset
}: {
  theme: Theme;
  onToggleTheme: () => void;
  subtitle?: string;
  view?: 'map' | 'grid';
  onReset?: () => void;
}) {
  return (
    <header className="pointer-events-none grid grid-cols-[1fr_auto] items-start gap-3 px-5 py-4 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
      <div className="min-w-0">
        <Link
          href="/"
          className="pointer-events-auto whitespace-nowrap font-serif text-xl leading-none tracking-tight sm:text-2xl md:text-3xl"
        >
          {site.name}
        </Link>
        <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.08em] text-ink/50 max-md:whitespace-nowrap md:text-[11px] md:tracking-[0.18em]">
          {subtitle}
        </p>
      </div>

      <div className="order-last col-span-2 flex justify-center md:order-none md:col-span-1">
        <div className="pointer-events-auto flex border border-ink/10 bg-ink/5 p-1 text-xs backdrop-blur-md">
          {(
            [
              ['map', '/', 'Map View'],
              ['grid', '/all', 'All Photos']
            ] as const
          ).map(([key, href, text]) => (
            <Link
              key={key}
              href={href}
              className={`px-3 py-1 ${view === key ? 'bg-ink text-page' : 'text-ink/70 hover:text-ink'}`}
            >
              {text}
            </Link>
          ))}
        </div>
      </div>

      <nav className="pointer-events-auto flex items-center justify-end gap-2.5 text-xs text-ink/70 sm:gap-6 sm:text-sm">
        <Link href="/places" className="hover:text-ink">
          Index
        </Link>
        <Link href="/about" className="hover:text-ink">
          About
        </Link>
        {site.portfolio && (
          <a
            href={site.portfolio}
            target="_blank"
            rel="noreferrer"
            className="hover:text-ink max-sm:hidden"
          >
            Main Portfolio ↗
          </a>
        )}
        <div className="flex gap-1.5 sm:gap-2">
          {onReset && (
            <button
              onClick={onReset}
              className={iconButton}
              aria-label="Reset map view"
              title="Reset map view"
            >
              ⟲
            </button>
          )}
          <button
            onClick={onToggleTheme}
            className={iconButton}
            aria-label="Switch between dark and light"
            title="Switch between dark and light"
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter({ hint }: { hint?: React.ReactNode }) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[10px] text-neutral-500 sm:text-xs">
      <div>{hint}</div>
      <div className="ml-auto flex items-center gap-3 sm:gap-4">
        {contactLinks.map(([text, href]) => (
          <a
            key={text}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="pointer-events-auto hover:text-ink"
          >
            {text}
          </a>
        ))}
        <span>
          © {new Date().getFullYear()} {site.name}
        </span>
      </div>
    </footer>
  );
}
