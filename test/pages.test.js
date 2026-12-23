import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const PAGES = { 'index.html': 'Paths', 'factory.html': 'Factory', 'missions.html': 'Missions', 'arena.html': 'Arena', 'editor.html': 'Editor' };
const menu = (html) => html.match(/<nav class="menu"[\s\S]*?<\/nav>/)[0].replace(/\r/g, '');

test('every page has the same menu, marking the page itself', () => {
  const plain = Object.keys(PAGES).map((f) => {
    const m = menu(fs.readFileSync(f, 'utf8'));
    assert.deepEqual([...m.matchAll(/aria-current="page">(\w+)/g)].map((x) => x[1]), [PAGES[f]], f);
    return m.replace(' aria-current="page"', '');
  });
  assert.equal(new Set(plain).size, 1);
  for (const [, href] of plain[0].matchAll(/href="([^"]+)"/g)) assert.ok(fs.existsSync(href), href);
});
