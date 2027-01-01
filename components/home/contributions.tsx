import type { CSSProperties } from 'react';
import { ContributionGraph } from '@/components/home/contribution-graph';
import { Reveal } from '@/components/reveal';
import data from '@/data/contributions.json';

const weeks = data.weeks as [date: string, count: number, level: number][][];
const RECENT = 22; // small screens show only this many weeks
const month = (c: number) => new Date(`${weeks[c][0][0]}T00:00:00Z`).getUTCMonth();

// A month label sits over the first week that starts in that month.
const labels = weeks.map(([[date]], c) => {
  const first = c === 0 ? month(1) === month(0) : month(c) !== month(c - 1);
  return first && c < weeks.length - 2 ? new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }) : '';
});

/** A year of GitHub activity, one cell per day, from data/contributions.json. */
export function Contributions() {
  return (
    <Reveal className="contrib" aria-label="GitHub contributions in the last year">
      <ContributionGraph total={data.total.toLocaleString('en-US')}>
        <div className="contrib-months" aria-hidden="true">
          {labels.map((label, c) => <span key={c} className={c < weeks.length - RECENT ? 'older' : undefined}>{label}</span>)}
        </div>
        <div className="contrib-grid" aria-hidden="true">
          {weeks.map((week, c) => (
            <div key={c} className={`contrib-week${c < weeks.length - RECENT ? ' older' : ''}`} style={{ '--c': c } as CSSProperties}>
              {week.map(([date, count, level]) => <span key={date} className="contrib-day" data-l={level} data-d={date} data-n={count} />)}
            </div>
          ))}
        </div>
      </ContributionGraph>
      <div className="contrib-foot">
        <a className="mono" href="https://github.com/imthaghost">github.com/imthaghost</a>
        <div className="legend" aria-hidden="true">
          <span className="mono">Less</span>
          {[0, 1, 2, 3, 4].map((level) => <span key={level} className="contrib-day" data-l={level} />)}
          <span className="mono">More</span>
        </div>
      </div>
    </Reveal>
  );
}
