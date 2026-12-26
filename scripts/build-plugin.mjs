// Bundles the local server into plugin/server.mjs and plugin/lib/, with the licences of everything bundled.
// The output is readable, not minified, in files small enough to review (the Claude plugin directory asks for under 256 KiB).
// Usage: node scripts/build-plugin.mjs [output folder]
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { rolldown } from 'rolldown';

const out = process.argv[2] ?? 'plugin';
// Parts of the packages that this server never uses.
const UNUSED = [
  // Checks answers to forms that a server shows the user; this one shows none.
  [/ajv-provider\.js$/, `export class AjvJsonSchemaValidator { getValidator() { throw new Error('Form validation is not included in this build.'); } }`],
  // Validation messages in 40+ languages; English is loaded separately.
  [/zod\/v4\/locales\/index\.js$/, `export { default as en } from './en.js';`],
];
const seen = new Set();
const trim = {
  name: 'leave-out-unused',
  load(id) {
    const hit = UNUSED.find(([file]) => file.test(id));
    if (hit) seen.add(hit);
    return hit?.[1];
  },
};

const bundle = await rolldown({ input: { server: 'src/local.ts' }, platform: 'node', plugins: [trim], transform: { target: 'node22' } });
rmSync(`${out}/lib`, { recursive: true, force: true });
const maxSize = 200 * 1024;
const { output } = await bundle.write({
  dir: out, format: 'esm', minify: false, comments: { legal: false },
  entryFileNames: '[name].mjs', chunkFileNames: 'lib/[name].mjs', strictExecutionOrder: true,
  codeSplitting: { groups: [
    { name: 'zod-core', test: /node_modules\/zod\/v4\/core\//, maxSize },
    { name: 'zod', test: /node_modules\/zod\//, maxSize },
    { name: 'mcp-sdk', test: /node_modules\/(@modelcontextprotocol|zod-to-json-schema)\//, maxSize },
    { name: 'xml-parser', test: /node_modules\//, maxSize },
    { name: 'data', test: /src\/.*\.json$/ },
    { name: 'tools', test: /src\/(?!local)/ },
  ] },
});
if (seen.size !== UNUSED.length) throw new Error('A package changed its layout: check UNUSED in scripts/build-plugin.mjs');

const files = output.filter((o) => o.type === 'chunk');
const dirs = new Set(files.flatMap((o) => Object.entries(o.modules)).filter(([, m]) => m.renderedLength > 0)
  .map(([id]) => /^.*node_modules\/(?:@[^/]+\/)?[^/]+/.exec(id)?.[0]).filter(Boolean));
const notices = [...dirs].sort().map((dir) => {
  const { name, version, license, author } = JSON.parse(readFileSync(`${dir}/package.json`, 'utf8'));
  const file = readdirSync(dir).find((f) => /^licen[sc]e/i.test(f));
  return `${name} ${version} (${license})\n\n${file ? readFileSync(`${dir}/${file}`, 'utf8').trim() : `Licensed under ${license} by ${author?.name ?? author ?? 'its authors'}. The package has no licence file.`}\n`;
});
writeFileSync(resolve(out, 'THIRD_PARTY_NOTICES.txt'), `This plugin contains code from these packages:\n\n${notices.join(`\n${'-'.repeat(72)}\n\n`)}`);
for (const f of files) console.log(`${String(Math.ceil(Buffer.byteLength(f.code) / 1024)).padStart(5)} KB  ${f.fileName}`);
