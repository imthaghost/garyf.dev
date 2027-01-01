import type { NextConfig } from 'next';

// The site used to be plain .html files. Those addresses are linked from elsewhere, so they
// all forward to the page that replaced them.
const moved = ['resume', 'projects', 'articles', 'hobbies', 'caprover-guide', 'echo-stock-api', 'rotating-ips-go'];

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.garyf.dev' }],
        destination: 'https://garyf.dev/:path*',
        permanent: true,
      },
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/post.html', destination: '/rotating-ips-go', permanent: true },
      ...moved.map((page) => ({ source: `/${page}.html`, destination: `/${page}`, permanent: true })),
    ];
  },
};

export default config;
