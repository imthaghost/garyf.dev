import { Icon } from '@/components/icon';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <span className="mono">
          garyf.dev<span className="colophon"> · built with Next.js · <a href="https://github.com/imthaghost/garyf.dev">source</a></span>
        </span>
        <div className="footer-links">
          <a href="https://github.com/imthaghost"><Icon name="github" /><span>GitHub</span></a>
          <a href="https://www.linkedin.com/in/frederickgary"><Icon name="linkedin" /><span>LinkedIn</span></a>
          <a href="mailto:hello@garyf.dev"><Icon name="mail" /><span>Email</span></a>
        </div>
      </div>
    </footer>
  );
}
