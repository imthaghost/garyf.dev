import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { codeToHtml } from 'shiki';

/** A Go listing from content/gists, highlighted when the page is built, with a link to the gist it came from. */
export async function Gist({ file, name, id }: { file: string; name: string; id: string }) {
  const code = await readFile(join(process.cwd(), 'content/gists', `${file}.go`), 'utf8');
  const html = await codeToHtml(code.trimEnd(), { lang: 'go', theme: 'github-dark' });
  return (
    <figure className="listing">
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <figcaption><a href={`https://gist.github.com/${id}`}>{name}</a></figcaption>
    </figure>
  );
}
