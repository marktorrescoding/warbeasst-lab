import { defineConfig } from 'vite';

// The art engine lives next door, so the test pages and the game draw the same animals.
// eslint-disable-next-line import/no-default-export -- vite only reads a default export
export default defineConfig({
  // Where the saves are kept, for a page that has a server. Not set, as for the artifact: then nothing about it gets into the page.
  define: { SAVES: JSON.stringify(process.env['VITE_SAVES'] ?? ''), BUILT: String(Date.now()) },
  base: './', // it may be served from a folder, as on GitHub Pages
  server: { fs: { allow: ['..'] } },
});
