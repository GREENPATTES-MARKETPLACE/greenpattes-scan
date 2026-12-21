import { defineConfig } from 'vite';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

// Génère dist/sw.js avec la liste des fichiers à mettre en cache (pré-cache)
// et une version unique par build, pour que l'appli fonctionne hors ligne.
function serviceWorker() {
  return {
    name: 'greenpattes-sw',
    apply: 'build',
    closeBundle() {
      const dist = 'dist';
      const files = [];
      const walk = (dir) => {
        for (const f of readdirSync(dir)) {
          const p = join(dir, f);
          if (statSync(p).isDirectory()) walk(p);
          else if (!p.endsWith('sw.js') && !p.endsWith('.map') && !p.endsWith('.woff') && !p.endsWith('.nojekyll') && !/classements\/.*\.json$/.test(p.split('\\').join('/'))) files.push('./' + relative(dist, p).split('\\').join('/'));
        }
      };
      walk(dist);
      const version = new Date().toISOString();
      const src = readFileSync('src/sw-template.js', 'utf8')
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(files.filter((f) => f !== './index.html').concat('./')));
      writeFileSync(join(dist, 'sw.js'), src);
    },
  };
}

export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 600 },
  plugins: [serviceWorker()],
});
