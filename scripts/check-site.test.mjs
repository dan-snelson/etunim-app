// Tests for check-site.mjs: one good fixture site, one fault at a time, and the real site.
// Run with: node --test scripts/check-site.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSite, findAppRepo, USAGE_STRINGS, pngSize, textOf, textsWithClass } from './check-site.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function png(width, height, last = 0) {
  const bytes = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes, 0);
  bytes.writeUInt32BE(13, 8);
  bytes.write('IHDR', 12, 'ascii');
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  bytes[32] = last; // a different last byte makes a different picture of the same size
  return bytes;
}

function layout(body) {
  return `<!doctype html><html lang="en"><head><title>Etunim</title></head><body>
<header><a class="brand" href="index.html"><img src="images/icon.png" alt="" width="32" height="32">Etunim</a>
<nav><a href="support.html">Support</a><a href="privacy.html">Privacy</a></nav></header>
<main>${body}</main>
<footer><p><a href="index.html">Home</a></p></footer></body></html>`;
}

const GOOD_INDEX = `<h1 id="top">Etunim</h1>
<p><a href="privacy.html#usage-data">Usage</a> <a href="#top">Top</a></p>
<picture><source srcset="screenshots/web/iphone/01-dark.png" media="(prefers-color-scheme: dark)">
<img src="screenshots/web/iphone/01.png" alt="The rings" width="460" height="1000"></picture>`;

const GOOD_PRIVACY = `<h2 id="usage-data">Usage Data</h2>
<ul>${USAGE_STRINGS.map((line) => `<li class="usage">${line}</li>`).join('')}</ul>`;

/** A small site that passes every check, with `changes` written over it ({ file: contents | null }). */
function makeSite(changes = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'etunim-site-'));
  const site = path.join(dir, 'etunim-app');
  const files = {
    'index.html': layout(GOOD_INDEX),
    'privacy.html': layout(GOOD_PRIVACY),
    'support.html': layout('<h1 id="support">Support</h1>'),
    'README.md': '# Etunim\n',
    'images/icon.png': png(128, 128),
    'screenshots/web/iphone/01.png': png(460, 1000),
    'screenshots/web/iphone/01-dark.png': png(460, 1000, 1),
    ...changes,
  };
  for (const [name, contents] of Object.entries(files)) {
    if (contents === null) continue;
    mkdirSync(path.dirname(path.join(site, name)), { recursive: true });
    writeFileSync(path.join(site, name), contents);
  }
  return { dir, site };
}

/** A fake Etunim repository next to the site, named `name`, whose project.yml is `project`. */
function makeAppRepo(dir, { name = 'Etunim', project } = {}) {
  const app = path.join(dir, name);
  mkdirSync(path.join(app, 'Packages', 'EtunimKit'), { recursive: true });
  const yml = project === undefined ? USAGE_STRINGS.map((l, i) => `        NSHealthKey${i}: ${l}`).join('\n') : project;
  if (yml !== null) writeFileSync(path.join(app, 'project.yml'), yml);
  return app;
}

function problemsFor(changes, options = { appRepo: null }) {
  const { dir, site } = makeSite(changes);
  try {
    return checkSite(site, options).problems;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function assertOneProblem(problems, pattern) {
  assert.equal(problems.length, 1, `expected one problem, got:\n${problems.join('\n')}`);
  assert.match(problems[0], pattern);
}

test('the good fixture site passes', () => {
  assert.deepEqual(problemsFor({}), []);
});

test('a link to a missing file fails', () => {
  assertOneProblem(problemsFor({ 'support.html': layout('<a href="missing.html">x</a>') }), /support\.html: href="missing\.html" points at a file that does not exist/);
});

test('a missing image fails', () => {
  assertOneProblem(problemsFor({ 'support.html': layout('<img src="images/none.png" alt="" width="1" height="1">') }), /src="images\/none\.png" points at a file that does not exist/);
});

test('an anchor that is not on the page fails, on this page and another', () => {
  assertOneProblem(problemsFor({ 'support.html': layout('<a href="#nowhere">x</a>') }), /#nowhere, which is not on support\.html/);
  assertOneProblem(problemsFor({ 'support.html': layout('<a href="privacy.html#nowhere">x</a>') }), /#nowhere, which is not on privacy\.html/);
});

test('a percent-encoded link to a file with a space passes', () => {
  assert.deepEqual(problemsFor({
    'support.html': layout('<a href="files/Etunim%20Notes.txt" download>t</a>'),
    'files/Etunim Notes.txt': 'x',
  }), []);
});

test('external links are not checked', () => {
  assert.deepEqual(problemsFor({ 'support.html': layout('<a href="https://example.com/x#y">x</a> <a href="mailto:a@b.c">m</a>') }), []);
});

test('an image without alt fails', () => {
  assertOneProblem(problemsFor({ 'support.html': layout('<img src="images/icon.png" width="32" height="32">') }), /has no alt/);
});

test('an image without width and height fails', () => {
  assertOneProblem(problemsFor({ 'support.html': layout('<img src="images/icon.png" alt="">') }), /has no width and height/);
});

test('a page without the header, nav, brand link, or footer fails', () => {
  const page = '<!doctype html><html><body><main>x</main></body></html>';
  const problems = problemsFor({ 'support.html': page });
  assert.ok(problems.some((p) => /support\.html: no <header>/.test(p)), problems.join('\n'));
  assert.ok(problems.some((p) => /support\.html: no <footer>/.test(p)), problems.join('\n'));
  assertOneProblem(problemsFor({ 'support.html': layout('x').replace(/<nav>[\s\S]*?<\/nav>/, '') }), /the header has no <nav>/);
  assertOneProblem(problemsFor({ 'support.html': layout('x').replace('class="brand" ', '') }), /no brand link to index\.html/);
});

test('a missing index.html or privacy.html fails', () => {
  const noIndex = problemsFor({ 'index.html': null });
  assert.ok(noIndex.some((p) => /^index\.html: missing/.test(p)), noIndex.join('\n'));
  const noPrivacy = problemsFor({ 'privacy.html': null, 'index.html': layout(GOOD_INDEX.replace('privacy.html#usage-data', '#top')) });
  assert.ok(noPrivacy.some((p) => /^privacy\.html: missing/.test(p)), noPrivacy.join('\n'));
});

test('a usage string that differs by a character fails', () => {
  const changed = GOOD_PRIVACY.replace('as a workout.', 'as a workout');
  const problems = problemsFor({ 'privacy.html': layout(changed) });
  assert.equal(problems.length, 2, problems.join('\n'));
  assert.match(problems[0], /privacy\.html: the usage string "Etunim saves each finished interval session/);
  assert.match(problems[1], /is marked as a usage string but is not one of project\.yml's/);
});

test('a web screenshot whose pixels differ from its attributes fails', () => {
  assertOneProblem(problemsFor({ 'screenshots/web/iphone/01.png': png(1320, 2868) }), /01\.png is 1320 x 2868, but the page says 460 x 1000/);
});

test('a dark-mode source whose pixels differ from its img fails', () => {
  assertOneProblem(problemsFor({ 'screenshots/web/iphone/01-dark.png': png(460, 1001) }), /01-dark\.png is 460 x 1001, but the page says 460 x 1000/);
});

test('a dark-mode source that is the same image as its img fails', () => {
  assertOneProblem(problemsFor({ 'screenshots/web/iphone/01-dark.png': png(460, 1000) }), /01-dark\.png is the same image as screenshots\/web\/iphone\/01\.png/);
});

test('a store screenshot loaded by a page fails, in src and in srcset', () => {
  assertOneProblem(problemsFor({
    'support.html': layout('<img src="screenshots/iphone/01.png" alt="" width="1320" height="2868">'),
    'screenshots/iphone/01.png': png(1320, 2868),
  }), /support\.html: screenshots\/iphone\/01\.png is a store screenshot/);
  assertOneProblem(problemsFor({
    'index.html': layout(GOOD_INDEX.replace('srcset="screenshots/web/iphone/01-dark.png"', 'srcset="screenshots/iphone/01-dark.png"')),
    'screenshots/iphone/01-dark.png': png(1320, 2868, 1),
  }), /index\.html: screenshots\/iphone\/01-dark\.png is a store screenshot/);
});

test('a link to a store screenshot is not a page loading it', () => {
  assert.deepEqual(problemsFor({
    'support.html': layout('<a href="screenshots/iphone/01.png">Full size</a>'),
    'screenshots/iphone/01.png': png(1320, 2868),
  }), []);
});

test('a web screenshot that is not a PNG fails', () => {
  assertOneProblem(problemsFor({ 'screenshots/web/iphone/01.png': 'not a png' }), /01\.png is not a PNG/);
});

test('a leftover from the Lungan site fails, in a page, the README, and a form', () => {
  assertOneProblem(problemsFor({ 'support.html': layout('See LUNGAN Help.') }), /support\.html: mentions Lungan/);
  assertOneProblem(problemsFor({ 'README.md': 'https://github.com/dan-snelson/lungan-app' }), /README\.md: mentions Lungan/);
  assertOneProblem(problemsFor({ '.github/ISSUE_TEMPLATE/bug_report.yml': 'name: Bug\nbody: [] # jFBnGsS9' }), /\.github\/ISSUE_TEMPLATE\/bug_report\.yml: has Lungan's TestFlight code/);
  assertOneProblem(problemsFor({ '.github/DISCUSSION_TEMPLATE/ideas.yml': 'https://apps.apple.com/app/id6846287742' }), /ideas\.yml: has Lungan's App Store ID/);
});

test('a page that says there are no analytics fails', () => {
  assertOneProblem(problemsFor({ 'index.html': layout(GOOD_INDEX + '<p>No ads. No Analytics.</p>') }), /index\.html: says "no analytics"/);
});

test('files outside the pages, README, and forms are not checked for leftovers', () => {
  assert.deepEqual(problemsFor({ 'scripts/notes.txt': 'Copied from Lungan.', '.github/workflows/x.yml': 'lungan' }), []);
});

test('the Etunim repository is found next to the site by its Packages/EtunimKit', () => {
  for (const name of ['Etunim', 'etunim']) {
    const { dir, site } = makeSite();
    try {
      assert.equal(findAppRepo(site), undefined);
      const app = makeAppRepo(dir, { name });
      // On a case-insensitive disk (the Mac's default) ../Etunim also finds a folder named etunim.
      assert.equal(findAppRepo(site)?.toLowerCase(), app.toLowerCase());
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test('usage strings match project.yml, quoted or not', () => {
  const quoted = USAGE_STRINGS.map((l, i) => `  KEY${i}: ${i % 2 ? `'${l}'` : `"${l}"`}`).join('\n');
  for (const project of [undefined, quoted]) {
    const { dir, site } = makeSite();
    try {
      makeAppRepo(dir, { project });
      const { problems, notes } = checkSite(site);
      assert.deepEqual(problems, []);
      assert.deepEqual(notes, []);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test('a usage string that changed in the Etunim repository fails', () => {
  const { dir, site } = makeSite();
  try {
    const project = USAGE_STRINGS.map((l, i) => `KEY${i}: ${i === 2 ? l.replace('heart rate', 'pulse') : l}`).join('\n');
    makeAppRepo(dir, { project });
    assertOneProblem(checkSite(site).problems, /the usage string "Etunim reads heart rate and energy[^"]*" is no longer in project\.yml/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a usage string that is only part of a line in project.yml fails', () => {
  const { dir, site } = makeSite();
  try {
    const project = USAGE_STRINGS.map((l, i) => `KEY${i}: ${i === 0 ? `${l} Also more.` : l}`).join('\n');
    makeAppRepo(dir, { project });
    assertOneProblem(checkSite(site).problems, /"Etunim reads the workouts it saved[^"]*" is no longer in project\.yml/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('an Etunim repository without project.yml fails', () => {
  const { dir, site } = makeSite();
  try {
    makeAppRepo(dir, { project: null });
    assertOneProblem(checkSite(site).problems, /has no project\.yml/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('without the Etunim repository the comparison is skipped with a note', () => {
  const { dir, site } = makeSite();
  try {
    const { problems, notes } = checkSite(site);
    assert.deepEqual(problems, []);
    assert.equal(notes.length, 1);
    assert.match(notes[0], /not next to this one/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('helpers: entities, nested elements, and PNG headers', () => {
  assert.equal(textOf('<strong>A&rsquo;s &amp; B&#8230;</strong>\n  C'), 'A’s & B… C');
  assert.deepEqual(textsWithClass('<ul><li class="x y">one</li><li>two</li><li class="y">three</li></ul>', 'y'), ['one', 'three']);
  const { dir } = makeSite();
  try {
    const file = path.join(dir, 'p.png');
    writeFileSync(file, png(460, 1000));
    assert.deepEqual(pngSize(file), { width: 460, height: 1000 });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the real site passes', (t) => {
  const { problems, notes } = checkSite(REPO);
  for (const note of notes) t.diagnostic(note);
  assert.deepEqual(problems, []);
});
