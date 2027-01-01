import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Figure } from '@/components/figure';
import { Headline } from '@/components/headline';
import { CloneDrawing } from '@/components/home/clone-drawing';
import { Contributions } from '@/components/home/contributions';
import { Pgp } from '@/components/home/pgp';
import { PhotoDeck } from '@/components/home/photo-deck';
import { WorkCard } from '@/components/home/work-card';
import { Icon } from '@/components/icon';
import { Reveal } from '@/components/reveal';
import { CONTOURS } from '@/lib/contours';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  path: '/',
  description: 'Gary Frederick is a backend engineer building systems in Go, currently at Pryon.',
});

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="enter">
          <p className="handle"><a href="https://github.com/imthaghost">@imthaghost</a><Pgp /></p>
          <Headline>Backend engineer building distributed systems in Go and Rust</Headline>
          <p>Now at Pryon, working on diagnostics and monitoring. Before that at HashiCorp, where I led the first Vault GitHub plugin.</p>
          <div className="actions">
            <Link className="btn btn-primary btn-lg" href="/projects">See my work</Link>
            <Link className="btn btn-secondary btn-lg" href="/resume">Resume <Icon name="arrow-right" /></Link>
          </div>
        </div>
        <Figure name="rack" hint="rack · pull a node" idle="rest" assemble />
      </section>

      <div className="home-body">
        <Reveal aria-labelledby="work-title">
          <h2 className="section-title" id="work-title">Projects</h2>
          <div className="work">
            <WorkCard href="/projects#cordee-title" kind="route">
              <div className="work-art work-map">
                <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: CONTOURS }} />
                <p className="work-read mono"><span>Rysy · High Tatras</span><output>2,499 m</output></p>
              </div>
              <div className="work-body">
                <p className="mono"><img className="cordee-mark" src="/images/logo-cordee.svg" width={30} height={12} alt="" />Now · private testing</p>
                <h3>Cordee <Icon name="arrow-right" /></h3>
                <p>An app for finding mountain partners. Routes are drawn on 3D terrain built from open lidar and elevation data, served by a Go server.</p>
              </div>
            </WorkCard>
            <WorkCard href="/projects#blackhole-title" kind="code">
              <div className="work-art work-hole">
                <canvas aria-hidden="true" />
                <p className="work-read mono"><span>send ./report.pdf</span><output>7-clockwork-crossover</output></p>
              </div>
              <div className="work-body">
                <p className="mono"><i className="lang-dot" style={{ '--lang': '#dea584' } as CSSProperties} />Rust · open source</p>
                <h3>Blackhole <Icon name="arrow-right" /></h3>
                <p>End-to-end encrypted file transfer. SPAKE2 key exchange on a short code, crypto compiled to WebAssembly, and a relay that only ever sees ciphertext.</p>
              </div>
            </WorkCard>
            <WorkCard href="https://github.com/goclone-dev/goclone" kind="clone">
              <div className="work-art work-clone">
                <CloneDrawing />
                <p className="work-read mono"><span>goclone &lt;url&gt;</span><output>10 / 10 files</output></p>
              </div>
              <div className="work-body">
                <p className="mono"><i className="lang-dot" style={{ '--lang': '#00add8' } as CSSProperties} />Go · open source</p>
                <h3>goclone <Icon name="arrow-up-right" /></h3>
                <p>A website cloner. It fetches a site’s pages, styles, scripts and images on concurrent goroutines and copies the whole thing to your computer in seconds.</p>
              </div>
            </WorkCard>
          </div>
        </Reveal>

        <Contributions />

        <Reveal className="about">
          <div>
            <h2 className="section-title">About</h2>
            <p className="prose-sm">
              I’ve worked on backend systems since 2020: secrets management on HashiCorp Vault, server
              tooling for video at Twitch, and now diagnostics and monitoring at Pryon. Most of it is Go,
              some of it Rust. Away from the keyboard I’m usually in the mountains, often with my husky.
            </p>
          </div>
          <PhotoDeck />
        </Reveal>
      </div>
    </>
  );
}
