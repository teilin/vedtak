import { renderToString } from 'react-dom/server';
import { App } from './App';
import { dataFiles, type SiteData } from './data';

export { dataFiles };

/** Used by scripts/prerender.mjs to turn the app into static HTML at build time. */
export function render(data: SiteData): string {
  return renderToString(<App data={data} />);
}
