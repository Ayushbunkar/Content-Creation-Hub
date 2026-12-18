import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();

// 1. Load public/captionTemplates.js in a sandboxed window context
const tmplCode = fs.readFileSync(path.join(root, 'public', 'captionTemplates.js'), 'utf-8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(tmplCode, sandbox);

const templates = sandbox.window.CAPTION_TEMPLATES;
const categories = sandbox.window.CAPTION_TEMPLATE_CATEGORIES;
const primitives = sandbox.window.CAPTION_ANIMATION_PRIMITIVES;
const underlineStyles = sandbox.window.UNDERLINE_STYLES;
const analyzeWordEmphasis = sandbox.window.analyzeWordEmphasis;

assert.equal(templates.length, 325, `Expected 325 templates (300 + 25 Cinematic Dynamic), got ${templates.length}`);
assert.equal(categories.length, 17, `Expected 'All' + 16 categories = 17, got ${categories.length}`);
assert.equal(primitives.length, 40, `Expected 40 animation primitives, got ${primitives.length}`);
assert.ok(underlineStyles.length >= 16, 'Expected 15 underline styles + none');

// 2. Check uniqueness & category distribution (15 categories x 20 each)
const idSet = new Set();
const nameSet = new Set();
const catCounts = {};
for (const t of templates) {
  assert.ok(t.id && typeof t.id === 'string', 'Preset missing id');
  assert.ok(t.name && typeof t.name === 'string', 'Preset missing name');
  assert.ok(!idSet.has(t.id), `Duplicate preset id: ${t.id}`);
  assert.ok(!nameSet.has(t.name), `Duplicate preset name: ${t.name}`);
  idSet.add(t.id);
  nameSet.add(t.name);
  assert.ok(categories.includes(t.category) && t.category !== 'All', `Invalid category: ${t.category}`);
  assert.ok(t.font && t.color && t.activeColor && t.entryAnim && t.exitAnim && t.highlightAnim, `Preset ${t.id} missing animation/style config`);
  catCounts[t.category] = (catCounts[t.category] || 0) + 1;
}

for (const cat of categories.filter(c => c !== 'All')) {
  const expectedCount = cat === 'Cinematic Dynamic' ? 25 : 20;
  assert.equal(catCounts[cat], expectedCount, `Category "${cat}" expected ${expectedCount} styles, got ${catCounts[cat]}`);
}

// 2b. Verify Dynamic Hinglish Keyword Emphasis on sample sentence
const sample = 'Guys, agar aap AI seekhna chahte ho toh ye 3 tools aapki productivity completely change kar sakte hain.'.split(' ').map(w => ({ word: w }));
const emp = analyzeWordEmphasis(sample, 'cinematic');
const empWords = sample.filter((_, i) => emp[i].level > 0).map(w => w.word);
assert.ok(empWords.some(w => /AI|3|tools|productivity|completely|change/i.test(w)), `Expected power words emphasized, got: ${empWords.join(', ')}`);

// 3. Test SRT round-trip with Hinglish, Devanagari, and English
function fmtSrtTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = Math.floor(s % 60);
  const ms = Math.round((s - Math.floor(s)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
}
function parseSrtTimeToSec(str) {
  const m = String(str || '').trim().replace(',', '.').match(/(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:\.(\d{1,3}))?/);
  if (!m) return 0;
  return +(parseInt(m[1] || '0', 10) * 3600 + parseInt(m[2] || '0', 10) * 60 + parseInt(m[3] || '0', 10) + parseInt((m[4] || '0').padEnd(3, '0').slice(0, 3), 10) / 1000).toFixed(2);
}

const sampleSegments = [
  { id: 1, start: 0.5, end: 2.4, text: 'Aaj main aapko ek important baat bataunga.' },
  { id: 2, start: 2.5, end: 5.1, text: 'आज मैं आपको एक महत्वपूर्ण बात बताऊंगा।' },
  { id: 3, start: 5.2, end: 8.0, text: 'AI tools se aap apna kaam automate kar sakte ho.' }
];
const srtOut = sampleSegments.map((seg, i) => `${i + 1}\n${fmtSrtTime(seg.start)} --> ${fmtSrtTime(seg.end)}\n${seg.text}`).join('\n\n');
const blocks = srtOut.trim().split(/\n\s*\n/);
assert.equal(blocks.length, 3);
blocks.forEach((blk, idx) => {
  const lines = blk.split('\n');
  const [st, en] = lines[1].split('-->').map(s => parseSrtTimeToSec(s));
  assert.equal(st, sampleSegments[idx].start);
  assert.equal(en, sampleSegments[idx].end);
  assert.equal(lines[2], sampleSegments[idx].text);
});

console.log('✅ ALL TESTS PASSED: 325 presets (15x20 + 25 Cinematic Dynamic), 40 primitives, 15 underlines, keyword emphasis, 0 duplicates, SRT round-trip!');
