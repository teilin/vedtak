import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/source-serif-4';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles.css';
import { App } from './App';
import { loadAll } from './data';

// The built index.html already holds the pre-rendered page (scripts/prerender.mjs), so crawlers and
// readers without JavaScript see everything. Load the data first, then take over the page.
const root = document.getElementById('root')!;
loadAll().then(
  (data) =>
    createRoot(root).render(
      <StrictMode>
        <App data={data} />
      </StrictMode>,
    ),
  (e: Error) => {
    // Keep the pre-rendered page if it is there; only show an error on an empty page (dev server).
    if (!root.firstElementChild) {
      const p = document.createElement('p');
      p.className = 'loading';
      p.textContent = `Saken kunne ikke behandles: ${e.message}`;
      root.append(p);
    }
    console.error(e);
  },
);
