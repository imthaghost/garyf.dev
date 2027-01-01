import { Headline } from '@/components/headline';
import { Mountains } from '@/components/hobbies/mountains';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  path: '/hobbies',
  title: 'Hobbies',
  description: 'Mountains Gary Frederick has climbed, drawn in 3D from real elevation data.',
});

export default function Hobbies() {
  return (
    <>
      <div className="page-head enter">
        <Headline className="page-title">Hobbies</Headline>
        <p className="page-lede">What I get up to away from the keyboard.</p>
      </div>

      <section className="mountains" id="mountaineering" aria-labelledby="mountaineering-title">
        <h2 className="section-title" id="mountaineering-title">Mountaineering</h2>
        <p className="prose-sm">Mountains I’ve climbed, each drawn from real elevation data with the route to the top. Kazbek in the Caucasus, and the Tatras above Zakopane.</p>
        <Mountains />
        <p className="made">How it’s drawn: a Node script turns open elevation data and each route into a height grid, and three.js draws that grid in the page as a contour map. <a href="https://github.com/imthaghost/garyf.dev/blob/master/scripts/make-terrain.mjs">Read the script</a>.</p>
        <noscript><p className="prose-sm">The mountain is drawn with JavaScript, which is turned off in this browser.</p></noscript>
      </section>
    </>
  );
}
