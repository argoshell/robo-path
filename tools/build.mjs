// Copies the site into _site and stamps it with a version, so browsers never mix old and new files.
// Usage: node tools/build.mjs [version]
import fs from 'node:fs';

const version = (process.argv[2] ?? `local-${Date.now()}`).slice(0, 12);
const out = '_site';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);

for (const file of fs.readdirSync('.')) {
  if (!/\.(html|css|js|svg)$/.test(file)) continue;
  let text = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.js')) {
    text = text.replace(/((?:from|import) '\.\/[\w-]+\.js)'/g, `$1?v=${version}'`);
  }
  if (file.endsWith('.html')) {
    text = text
      .replace(/((?:src|href)="[\w-]+\.(?:js|css|svg))"/g, `$1?v=${version}"`)
      .replace('<meta name="version" content="dev">', `<meta name="version" content="${version}">`);
    if (!text.includes(`content="${version}"`)) throw new Error(`${file} has no version tag`);
  }
  const missed = text.match(/(?:from|import) '\.\/[^'?]+'/);
  if (missed) throw new Error(`${file}: not stamped: ${missed[0]}`);
  fs.writeFileSync(`${out}/${file}`, text);
}
fs.writeFileSync(`${out}/version.json`, JSON.stringify({ version }));
console.log(`Built ${out}, version ${version}`);
