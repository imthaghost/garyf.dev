import Link from 'next/link';
import { Headline } from '@/components/headline';
import { Icon } from '@/components/icon';
import { Reveal } from '@/components/reveal';
import { ARTICLES } from '@/lib/articles';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  path: '/articles',
  title: 'Articles',
  description: 'Notes on Go, networking and distributed systems.',
});

export default function Articles() {
  return (
    <>
      <div className="page-head enter narrow">
        <Headline className="page-title">Notes on Go, networking and distributed systems</Headline>
      </div>
      <Reveal className="narrow">
        <h2 className="sr-only">Articles</h2>
        <div className="post-list">
          {ARTICLES.map((article) => (
            <Link key={article.slug} className="post-row" href={`/${article.slug}`}>
              <div>
                <p className="mono">{article.meta}</p>
                <h2>{article.title}</h2>
                <p>{article.summary}</p>
              </div>
              <Icon name="arrow-right" />
            </Link>
          ))}
        </div>
      </Reveal>
    </>
  );
}
