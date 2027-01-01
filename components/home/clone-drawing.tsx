import type { CSSProperties } from 'react';

const after = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

/** goclone at work: a page on the left, four jobs in flight, and its copy appearing on the right. */
export function CloneDrawing() {
  return (
    <svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <g transform="translate(34 18)">
        <rect x="0" y="0" width="92" height="104" rx="5" />
        <path d="M0 14H92" />
        <circle cx="8" cy="7" r="1.6" />
        <path d="M62 7H84" />
        <rect x="9" y="23" width="74" height="26" rx="2.5" />
        <path d="M9 58H56" />
        <path d="M9 65H44" />
        <rect x="9" y="74" width="21" height="20" rx="2" />
        <rect x="35.500" y="74" width="21" height="20" rx="2" />
        <rect x="62" y="74" width="21" height="20" rx="2" />
      </g>
      {[[44, 0], [62, 260], [80, 120], [98, 420]].map(([y, delay]) => (
        <g key={y}>
          <path className="lane" d={`M130 ${y}H170`} />
          <circle className="job" cx="130" cy={y} r="2" style={after(delay)} />
        </g>
      ))}
      <rect className="ghost" x="174" y="18" width="92" height="104" rx="5" />
      <g className="copy" transform="translate(174 18)">
        <rect x="0" y="0" width="92" height="104" rx="5" style={after(120)} />
        <path d="M0 14H92" style={after(270)} />
        <circle cx="8" cy="7" r="1.6" style={after(480)} />
        <path d="M62 7H84" style={after(630)} />
        <rect x="9" y="23" width="74" height="26" rx="2.5" style={after(180)} />
        <path d="M9 58H56" style={after(420)} />
        <path d="M9 65H44" style={after(720)} />
        <rect x="9" y="74" width="21" height="20" rx="2" style={after(330)} />
        <rect x="35.500" y="74" width="21" height="20" rx="2" style={after(780)} />
        <rect x="62" y="74" width="21" height="20" rx="2" style={after(570)} />
      </g>
    </svg>
  );
}
