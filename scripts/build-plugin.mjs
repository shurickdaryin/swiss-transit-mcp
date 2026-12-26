// Bundles the local server into plugin/server.js, with the licences of everything bundled.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';

const { metafile } = await build({
  entryPoints: ['src/local.ts'], outfile: 'plugin/server.mjs', bundle: true, metafile: true,
  platform: 'node', format: 'esm', target: 'node22', legalComments: 'none', logLevel: 'warning',
  banner: { js: "// Built from src/local.ts by scripts/build-plugin.mjs. Do not edit.\nimport { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
const dirs = new Set(Object.values(metafile.outputs).flatMap((o) => Object.entries(o.inputs))
  .filter(([, i]) => i.bytesInOutput > 0).map(([f]) => /^.*node_modules\/(?:@[^/]+\/)?[^/]+/.exec(f)?.[0]).filter(Boolean));
const notices = [...dirs].sort().map((dir) => {
  const { name, version, license, author } = JSON.parse(readFileSync(`${dir}/package.json`, 'utf8'));
  const file = readdirSync(dir).find((f) => /^licen[sc]e/i.test(f));
  return `${name} ${version} (${license})\n\n${file ? readFileSync(`${dir}/${file}`, 'utf8').trim() : `Licensed under ${license} by ${author?.name ?? author ?? 'its authors'}. The package has no licence file.`}\n`;
});
writeFileSync('plugin/THIRD_PARTY_NOTICES.txt', `server.mjs contains code from these packages:\n\n${notices.join(`\n${'-'.repeat(72)}\n\n`)}`);
console.log(`plugin/server.mjs: ${Math.round(Object.values(metafile.outputs)[0].bytes / 1024)} KB, ${dirs.size} packages`);
