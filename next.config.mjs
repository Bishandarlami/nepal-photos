/** @type {import('next').NextConfig} */
const nextConfig = {
  // static files for hosting; off in dev so new folders work without a restart
  output: process.env.NODE_ENV === 'production' ? 'export' : undefined
};

// lets photo links work when the site is served from a sub-folder
nextConfig.env = { BASE_PATH: nextConfig.basePath ?? '' };

export default nextConfig;
