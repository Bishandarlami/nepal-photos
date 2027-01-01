import fs from 'fs';
import path from 'path';
import type { Metadata } from 'next';
import { contactLinks, site } from '@/data/site';
import { about } from '@/data/text';
import { PageShell } from '@/lib/gallery/page-shell';

const PORTRAIT = 'images/bishan.jpg';

export const metadata: Metadata = {
  title: `About — ${site.name}`
};

function Contacts({ className }: { className: string }) {
  if (!contactLinks.length) return null;

  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {contactLinks.map(([text, href]) => (
        <a
          key={text}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="border border-line px-4 py-2.5 font-mono text-xs uppercase tracking-wider hover:border-accent md:text-sm"
        >
          {text}
        </a>
      ))}
    </div>
  );
}

export default function About() {
  const hasPortrait = fs.existsSync(
    path.join(process.cwd(), 'public', PORTRAIT)
  );

  return (
    <PageShell>
      <section className="mx-auto grid max-w-5xl items-start gap-8 py-4 md:grid-cols-[2fr_3fr] md:gap-12">
        <figure className="w-full max-w-[280px] md:sticky md:top-8 md:mt-2 md:max-w-none">
          <div className="border border-line bg-page p-2.5">
            <div className="grid aspect-[3/4] w-full place-items-center overflow-hidden bg-surface md:aspect-[4/5]">
              {hasPortrait ? (
                <img
                  src={`${process.env.BASE_PATH ?? ''}/${PORTRAIT}`}
                  alt={site.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <p className="px-6 text-center font-mono text-xs text-muted">
                  Add your portrait as public/{PORTRAIT}
                </p>
              )}
            </div>
          </div>
          <figcaption className="mt-3 font-mono text-xs uppercase leading-relaxed tracking-widest text-muted">
            Fig. 00 — Self-portrait, Kathmandu · Archive started 2023
          </figcaption>
          {/* repeated here so visitors from social media see them first */}
          <Contacts className="mt-4" />
        </figure>

        <div>
          <h1 className="font-serif text-4xl leading-[1.05] tracking-tight md:text-5xl">
            {site.name}
          </h1>
          <div className="mt-5 border-t border-line">
            {about
              .filter(part => part.text)
              .map((part, i) => (
                <section key={part.title} className="grid gap-1 border-b border-line py-4 lg:grid-cols-[11rem_1fr] lg:gap-6">
                  <h2 className="font-mono text-xs uppercase tracking-wider text-muted md:text-[13px] lg:pt-1.5">
                    {String(i + 1).padStart(2, '0')} / {part.title}
                  </h2>
                  <p className="text-base leading-relaxed md:text-lg">
                    {part.text}
                  </p>
                </section>
              ))}
          </div>
          <Contacts className="mt-5" />
        </div>
      </section>
    </PageShell>
  );
}
