import { Headline } from '@/components/headline';
import { Icon } from '@/components/icon';
import { Reveal } from '@/components/reveal';
import { Stat } from '@/components/stat';
import { pageMetadata } from '@/lib/metadata';
import { EDUCATION, EXPERIENCE, type Role } from '@/lib/resume';

export const metadata = pageMetadata({
  path: '/resume',
  title: 'Resume',
  description: 'Experience, skills and education of Gary Frederick, backend engineer at Pryon.',
});

const PDF = '/files/Gary_Frederick_Resume.pdf';

const SKILLS = [
  ['Languages', ['Go', 'Rust', 'Python', 'TypeScript', 'SQL']],
  ['Infrastructure', ['AWS', 'GCP', 'Docker', 'Kubernetes', 'gRPC', 'Prometheus']],
  ['Data and frameworks', ['PostgreSQL', 'Yugabyte', 'Redis', 'Kafka', 'Echo', 'Axum', 'Tokio']],
] as const;

function Timeline({ title, roles }: { title: string; roles: Role[] }) {
  return (
    <Reveal className="section">
      <h2 className="section-title">{title}</h2>
      <ol className="timeline">
        {roles.map((role) => (
          <li key={role.org}>
            <div className="logo-tile"><img src={role.logo} width={22} height={22} alt={role.alt} /></div>
            <div>
              <p className="mono">{role.dates}</p>
              <h3 className="role-title">{role.title}</h3>
              <p className="role-org">{role.org}</p>
              {role.points && <ul className="bullets">{role.points.map((point) => <li key={point}>{point}</li>)}</ul>}
            </div>
          </li>
        ))}
      </ol>
    </Reveal>
  );
}

export default function Resume() {
  return (
    <>
      <div className="page-head enter">
        <Headline className="page-title">Resume</Headline>
        <p className="page-lede">Backend engineer working on distributed systems, monitoring and security in Go and Rust</p>
        <div className="page-actions">
          <a className="btn btn-primary" href={PDF} download><Icon name="download" /> Download PDF</a>
          <a className="btn btn-secondary" href={PDF} target="_blank" rel="noopener">View PDF</a>
        </div>
      </div>
      <Reveal className="stats resume-stats" aria-label="Highlights">
        <Stat value={1} prefix="$" suffix="M+" label="Revenue from the first Vault GitHub plugin, which I led" />
        <Stat value={500} suffix="k" label="Connections handled by ZLeague’s tournament backend" />
        <Stat value={5} suffix="×" label="Faster PaySplit server after I rewrote it in Go" />
      </Reveal>
      <div className="resume-grid">
        <div>
          <Timeline title="Experience" roles={EXPERIENCE} />
          <Timeline title="Education" roles={EDUCATION} />
        </div>
        <aside className="aside">
          {SKILLS.map(([title, skills]) => (
            <div className="panel" key={title}>
              <h2>{title}</h2>
              <ul className="skills">{skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>
            </div>
          ))}
          <div className="panel">
            <h2>Spoken</h2>
            <ul><li>English</li><li>Spanish</li><li>Polish</li></ul>
          </div>
          <a className="btn btn-secondary" href="https://www.linkedin.com/in/frederickgary"><Icon name="linkedin" /> LinkedIn</a>
        </aside>
      </div>
    </>
  );
}
