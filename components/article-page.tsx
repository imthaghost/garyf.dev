import Link from 'next/link';
import type { ReactNode } from 'react';
import { Figure } from '@/components/figure';
import { Headline } from '@/components/headline';
import { Icon } from '@/components/icon';
import type { FigureName } from '@/lib/figures';

type Props = {
  title: string;
  lede: string;
  meta: string;
  origin?: ReactNode;
  figure: FigureName;
  hint: string;
  children: ReactNode;
};

export function ArticlePage({ title, lede, meta, origin, figure, hint, children }: Props) {
  return (
    <article className="post">
      <header className="post-head enter">
        <Link className="back" href="/articles"><Icon name="arrow-left" /> Articles</Link>
        <Headline>{title}</Headline>
        <p>{lede}</p>
        <p className="mono" style={{ marginTop: 16 }}>{meta}</p>
        {origin && <p className="origin">{origin}</p>}
      </header>
      <Figure className="post-figure" name={figure} hint={hint} idle="rest" />
      <div className="prose">{children}</div>
    </article>
  );
}
