// Put your own links here. A link stays hidden while its value is empty.
export const site = {
  name: 'Bishan Darlami Magar',
  bio: "I'm a photographer based in Kathmandu. Thanks for checking out the site!",
  // your live address, e.g. 'https://you.github.io/photos' (no slash at the end).
  // Link previews on WhatsApp, LinkedIn etc. need it.
  url: 'https://nepal-photos.vercel.app',
  tagline: 'Nepal Visual Archive',
  portfolio: '', // e.g. 'https://your-main-site.com'
  instagram: 'https://www.instagram.com/bishan_darlami_magar/', // e.g. 'https://www.instagram.com/bishan_darlami_magar/'
  email: 'bishanthapa.magarsep23@cps.edu.np' // e.g. 'bishanthapa.magarsep23@cps.edu.np'
};

export const contactLinks = [
  ['Main Portfolio ↗', site.portfolio],
  ['Instagram ↗', site.instagram],
  ['Email', site.email && `mailto:${site.email}`]
].filter(([, href]) => href);

export const photoCount = (count: number) =>
  `${count} ${count === 1 ? 'photo' : 'photos'}`;
