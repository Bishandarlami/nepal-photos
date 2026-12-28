import type { Metadata } from 'next';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource/cormorant-garamond/400.css';
import { site } from '@/data/site';
import './globals.css';

const title = 'Bishan Darlami Magar — Nepal Visual Archive';
const description =
  'Interactive photography archive across Nepal by Bishan Darlami Magar.';
// preview images must be full web addresses
const ogImage = `${site.url || 'http://localhost:3000'}/og-image.jpg`;

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: title,
    locale: 'en_US',
    type: 'website',
    url: site.url || undefined,
    images: [{ url: ogImage, width: 1200, height: 630 }]
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [ogImage]
  }
};

// runs before the page paints, so a saved light theme doesn't flash dark
const themeScript = `try{if(localStorage.getItem('theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}`;

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {/* 35mm film grain */}
        <div aria-hidden className="film-grain" />
        {/* viewfinder corner marks */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-40 font-mono text-[10px] text-ink opacity-25"
        >
          <span className="absolute left-3 top-3">+</span>
          <span className="absolute right-3 top-3">+</span>
          <span className="absolute bottom-3 left-3">+</span>
          <span className="absolute bottom-3 right-3">+</span>
        </div>
        {children}
      </body>
    </html>
  );
}
