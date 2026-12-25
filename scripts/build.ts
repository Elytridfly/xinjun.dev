/** Bundles the browser code into public/assets. Wrangler runs this on every change and before a deploy. */
import { copyFile, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import * as esbuild from 'esbuild';
import { starter } from '../src/content/starter.ts';
import type { Content, Entry } from '../src/content/schema.ts';
import { DOCUMENT_NAMES } from '../src/resume/documents.ts';
import { buildDocument } from '../src/resume/pdf.ts';

const out = 'public/assets';
await mkdir(out, { recursive: true });

const FONTS = ['gabarito', 'atkinson-hyperlegible-next'];
for (const font of FONTS) {
  await copyFile(
    `node_modules/@fontsource-variable/${font}/files/${font}-latin-wght-normal.woff2`,
    `${out}/${font}.woff2`,
  );
}

// Served until the first save in /admin replaces it.
const published = Object.fromEntries(
  Object.entries(starter).map(([kind, entries]) => [kind, (entries as Entry[]).filter((e) => e.published)]),
) as unknown as Content;
for (const name of DOCUMENT_NAMES)
  await writeFile(`${out}/starter-${name}.pdf`, await buildDocument(name, published));

const shared: esbuild.BuildOptions = {
  bundle: true,
  minify: true,
  outdir: out,
  target: 'es2022',
  metafile: true,
  logLevel: 'warning',
};
const bundles: esbuild.BuildOptions[] = [
  { ...shared, entryPoints: ['src/client/theme.ts'], format: 'iife' },
  {
    ...shared,
    entryPoints: ['src/client/site.ts', 'src/client/admin.ts'],
    format: 'esm',
    splitting: true,
    chunkNames: 'chunk-[hash]',
  },
];

const results = await Promise.all(bundles.map((bundle) => esbuild.build(bundle)));

// Chunk names change with their content, so clear out the ones from earlier builds.
const current = new Set(
  results.flatMap(({ metafile }) => Object.keys(metafile!.outputs)).map((path) => basename(path)),
);
for (const file of await readdir(out)) {
  if (file.startsWith('chunk-') && !current.has(file)) await rm(`${out}/${file}`);
}
