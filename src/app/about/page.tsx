import fs from 'fs';
import path from 'path';
import { contactLinks, site } from '@/data/site';
import { PageShell } from '@/lib/gallery/page-shell';

const PORTRAIT = 'images/bishan.jpg';

export default function About() {
  const hasPortrait = fs.existsSync(
    path.join(process.cwd(), 'public', PORTRAIT)
  );

  return (
    <PageShell>
      <section className="mx-auto grid min-h-[calc(100vh-200px)] max-w-4xl content-center items-center gap-10 py-12 md:grid-cols-2 md:gap-14">
        <figure>
          <div className="grid aspect-[4/5] w-full place-items-center overflow-hidden border border-ink/15 bg-ink/5">
            {hasPortrait ? (
              <img
                src={`${process.env.BASE_PATH ?? ''}/${PORTRAIT}`}
                alt={site.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <p className="px-6 text-center font-mono text-[11px] text-ink/40">
                Add your portrait as public/{PORTRAIT}
              </p>
            )}
          </div>
          <figcaption className="mt-2 font-mono text-[10px] uppercase tracking-widest text-ink/50">
            Fig. 00 // Kathmandu, Nepal
          </figcaption>
        </figure>

        <div>
          <h1 className="font-serif text-3xl leading-[1.1] tracking-tight sm:text-4xl md:text-5xl">
            {site.name}
          </h1>
          <p className="mt-6 text-lg text-ink/80">{site.bio}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {contactLinks.map(([text, href]) => (
              <a
                key={text}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="border border-ink/15 px-4 py-2 font-mono text-xs uppercase tracking-wider hover:border-amber-500"
              >
                {text}
              </a>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
