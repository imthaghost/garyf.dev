import type { CSSProperties } from 'react';
import { Figure } from '@/components/figure';
import { Headline } from '@/components/headline';
import { Icon } from '@/components/icon';
import { Terminal } from '@/components/projects/terminal';
import { Reveal } from '@/components/reveal';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  path: '/projects',
  title: 'Projects',
  description: 'Projects by Gary Frederick: Cordee, Blackhole, goclone and other open source in Go and Rust.',
});

const REPOS = [
  { owner: 'goclone-dev', name: 'goclone', about: 'Website cloner that uses Go routines to copy a site to your computer in seconds', stars: '2.3k', forks: '416' },
  { owner: 'hashicorp', name: 'vault', about: 'Secrets management, encryption as a service and privileged access management', stars: '36.6k', forks: '4.8k' },
  { owner: 'imthaghost', name: 'scdl', about: 'SoundCloud music downloader', stars: '85', forks: '15' },
];

function Points({ children }: { children: string[] }) {
  return (
    <ul className="feature-points">
      {children.map((point) => <li key={point}><Icon name="check" /><span>{point}</span></li>)}
    </ul>
  );
}

export default function Projects() {
  return (
    <>
      <div className="page-head enter">
        <Headline className="page-title">Projects</Headline>
        <p className="page-lede">What I’m building now, and the open source I work on, mostly in Go and Rust.</p>
      </div>

      <div className="projects">
        <Reveal className="feature feature-now" aria-labelledby="cordee-title">
          <div className="feature-body">
            <p className="mono"><img className="cordee-mark" src="/images/logo-cordee.svg" width={30} height={12} alt="" />Working on now · private testing on iPhone</p>
            <h2 className="feature-title" id="cordee-title">Cordee</h2>
            <p className="feature-lede">An app for finding people to go into the mountains with. Say when you’ll be there, see who else is free, and go together. It starts in the Tatras.</p>
            <Points>{[
              'Post your valley and your days, and see whose dates cross yours. Profiles lead with the plan, not a photo',
              'A map of activities you can ask to join, with routes on 3D terrain built from open lidar and elevation data',
              'An Expo app with a Supabase backend, a Go server for the terrain, and a native recorder for the day out',
            ]}</Points>
            <div className="actions">
              <a className="btn btn-primary" href="https://usecordee.com/">usecordee.com <Icon name="arrow-up-right" /></a>
            </div>
          </div>
          <Figure name="party" hint="slide your dates" />
        </Reveal>

        <Reveal className="feature" aria-labelledby="blackhole-title">
          <div className="feature-body">
            <p className="mono"><i className="lang-dot" style={{ '--lang': '#dea584' } as CSSProperties} />Rust · v0.8.0 alpha · open source</p>
            <h2 className="feature-title" id="blackhole-title">Blackhole</h2>
            <p className="feature-lede">End-to-end encrypted, ephemeral file transfer. Share a short code and the file streams straight to the other side, with no accounts and nothing stored.</p>
            <Points>{[
              'A Rust implementation of Magic Wormhole: SPAKE2 key exchange on the code, NaCl SecretBox for the stream',
              'Peer to peer when it can, an encrypted relay that only sees ciphertext when it can’t',
              'A CLI and a web app, with the crypto compiled to WebAssembly for the browser',
            ]}</Points>
            <div className="actions">
              <a className="btn btn-primary" href="https://blackhole.rs">blackhole.rs <Icon name="arrow-up-right" /></a>
              <a className="btn btn-secondary" href="https://github.com/blackhole-rs/blackhole"><Icon name="github" /> Source</a>
            </div>
          </div>
          <Terminal />
        </Reveal>

        <Reveal className="pinned" aria-label="Open source">
          <h2 className="section-title">Open source</h2>
          <div className="repos">
            {REPOS.map(({ owner, name, about, stars, forks }) => (
              <article className="repo" key={name}>
                <h3><Icon name="book" /><a className="repo-link" href={`https://github.com/${owner}/${name}`}><span className="repo-owner">{owner}/</span>{name}</a></h3>
                <p>{about}</p>
                <div className="repo-meta mono">
                  <span><i className="lang-dot" style={{ '--lang': '#00add8' } as CSSProperties} />Go</span>
                  <span><Icon name="star" />{stars}</span>
                  <span><Icon name="fork" />{forks}</span>
                </div>
              </article>
            ))}
          </div>
          <a className="more" href="https://github.com/imthaghost">More on GitHub <Icon name="arrow-right" /></a>
        </Reveal>
      </div>
    </>
  );
}
