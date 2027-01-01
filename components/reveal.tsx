'use client';

import { useEffect, useRef, useState, type HTMLAttributes } from 'react';

/** A section that fades and rises once, when it enters the viewport. */
export function Reveal({ className = '', children, ...rest }: HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      io.disconnect();
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className={`${className} reveal${seen ? ' in' : ''}`.trim()} {...rest}>
      {children}
    </section>
  );
}
