import type { Metadata } from 'next';

type Page = {
  path: string;
  title?: string;
  description: string;
  type?: 'website' | 'article';
  /** Where the page was first published, when that is somewhere else. */
  canonical?: string;
};

export function pageMetadata({ path, title, description, type = 'website', canonical }: Page): Metadata {
  const full = title ? `${title} · Gary Frederick` : 'Gary Frederick';
  return {
    title: full,
    description,
    alternates: { canonical: canonical ?? path },
    openGraph: { type, siteName: 'Gary Frederick', title: full, description, url: path, images: '/images/ghost-avatar.png' },
    twitter: { card: 'summary' },
  };
}
