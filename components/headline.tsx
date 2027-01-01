import { Fragment, type CSSProperties } from 'react';

/** A page title whose words rise one after another. The motion is in site.css. */
export function Headline({ children, className = '' }: { children: string; className?: string }) {
  const words = children.split(' ');
  return (
    <h1 className={`${className} split`.trim()}>
      {words.map((word, i) => (
        <Fragment key={i}>
          <span className="w"><span style={{ '--i': i } as CSSProperties}>{word}</span></span>
          {i < words.length - 1 && ' '}
        </Fragment>
      ))}
    </h1>
  );
}
