// Run from any directory with node tests/languages.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const read = file => readFileSync(new URL(file, dist), 'utf8');
const files = readdirSync(new URL('lang/', dist)).filter(f => f.endsWith('.json'));
// privacy.html and terms.html: the Spider-Forge distribution's own English legal pages, outside the site's languages
const pages = readdirSync(dist).filter(f => f.endsWith('.html') && !['privacy.html', 'terms.html'].includes(f));
const base = JSON.parse(read('lang/en.json'));
const keys = Object.keys(base).sort();
assert.equal(files.length, 16);
const shape = text => [
 ...text.matchAll(/<[^>]+>|\n/g),
 ...text.matchAll(/<(?:code|kbd)\b[^>]*>.*?<\/(?:code|kbd)>/g)
].map(m => m[0]).sort();
for (const page of pages) {
 const html = read(page);
 assert.match(html, /class="languages"/, page);
 for (const [,key] of html.matchAll(/data-(?:msg|page-title)="([^"]+)"/g)) {
  assert.ok(base[key], page+' missing '+key);
 }
}
for (const file of files) {
 const data = JSON.parse(read('lang/'+file));
 assert.deepEqual(Object.keys(data).sort(),keys,file);
 for (const key of keys) {
  const value = data[key];
  assert.ok(typeof value === 'string' && value.trim(), file+' '+key);
  // Translations may reverse the order of the English and Hungarian legal links.
  assert.deepEqual(shape(value),shape(base[key]),file+' '+key);
 }
}
console.log(pages.length+' pages, '+files.length+' languages, '+keys.length+' entries each');
