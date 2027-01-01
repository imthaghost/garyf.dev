'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ARTICLES } from '@/lib/articles';

const LINKS = [
  ['/', 'Home'],
  ['/resume', 'Resume'],
  ['/projects', 'Projects'],
  ['/articles', 'Articles'],
  ['/hobbies', 'Hobbies'],
] as const;

export function SiteHeader() {
  const path = usePathname();
  const section = ARTICLES.some((article) => `/${article.slug}` === path) ? '/articles' : path;
  return (
    <header className="site-header">
      <div className="container">
        <Link className="brand" href="/">
          <img src="/images/ghost-avatar.png" width={28} height={28} alt="" />
          <span>Gary Frederick</span>
        </Link>
        <nav className="nav" aria-label="Main">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} aria-current={section === href ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="header-actions">
          <a className="btn btn-primary" href="mailto:hello@garyf.dev">Email me</a>
        </div>
      </div>
    </header>
  );
}
