// Run:  cd /home/wordpress/webruno-crm && node --test tests/mani-core.test.mjs
// Pure helpers of the Mani chat screen (assets/mani-core.js): no browser, no network, no install.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../assets/mani-core.js');

test('safeHref: only plain http(s) links without credentials', () => {
  assert.equal(C.safeHref('https://example.com/a?b=1'), 'https://example.com/a?b=1');
  assert.equal(C.safeHref('http://example.com'), 'http://example.com/');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'vbscript:x', '//evil.com', '/relative', 'https://user:pw@evil.com', 'not a url', '', null, undefined, 5]) {
    assert.equal(C.safeHref(bad), '', String(bad));
  }
});

test('inline: bold, code and links become tokens, everything else stays text', () => {
  assert.deepEqual(C.inline('a **b** `c` [d](https://x.io/p) e'), [
    { t: 'text', v: 'a ' }, { t: 'bold', v: 'b' }, { t: 'text', v: ' ' }, { t: 'code', v: 'c' }, { t: 'text', v: ' ' },
    { t: 'link', v: 'd', href: 'https://x.io/p' }, { t: 'text', v: ' e' },
  ]);
  assert.deepEqual(C.inline('plain'), [{ t: 'text', v: 'plain' }]);
  assert.deepEqual(C.inline(''), []);
});

test('inline: markup is never turned into HTML or an unsafe link', () => {
  const t = C.inline('<img src=x onerror=alert(1)> [click](javascript:alert(1)) [ok](https://a.b/c)');
  assert.ok(t.every((x) => x.t !== 'html'));
  assert.equal(t.filter((x) => x.t === 'link').length, 1);
  assert.equal(t.find((x) => x.t === 'link').href, 'https://a.b/c');
  assert.ok(t[0].v.includes('<img')); // kept as plain text: the screen writes it with textContent
  // a javascript: link in the usual markdown shape is not even matched by the link pattern
  assert.deepEqual(C.inline('[x](javascript:alert(1))'), [{ t: 'text', v: '[x](javascript:alert(1))' }]);
});

test('blocks: headings, bullets, numbers (Latin and Persian digits), paragraphs', () => {
  const b = C.blocks('# Title\nHello **you**\n- one\n* two\n1. first\n۲) second\n• dot');
  assert.deepEqual(b.map((x) => x.type), ['h', 'p', 'li', 'li', 'li', 'li', 'li']);
  assert.deepEqual(b.filter((x) => x.type === 'li').map((x) => x.marker), ['•', '•', '1.', '۲.', '•']);
  assert.equal(b[0].tokens[0].v, 'Title');
  assert.equal(b[1].tokens[1].t, 'bold');
});

test('blocks: "**bold**" at the start of a line is a paragraph, not a bullet', () => {
  const b = C.blocks('**Done** the page');
  assert.equal(b.length, 1);
  assert.equal(b[0].type, 'p');
});

test('blocks: gaps collapse, edges are trimmed, \\r\\n works, empty input is empty', () => {
  assert.deepEqual(C.blocks('\n\n a \r\n\r\n\r\n b \n\n').map((x) => x.type), ['p', 'gap', 'p']);
  assert.deepEqual(C.blocks(''), []);
  assert.deepEqual(C.blocks(null), []);
  assert.deepEqual(C.blocks(undefined), []);
  assert.deepEqual(C.blocks(' \n \n'), []);
});

test('plain: markdown marks are removed (clipboard / screen reader text)', () => {
  assert.equal(C.plain('# Hi\n**bold** and `code` and [link](https://a.b)'), 'Hi\nbold and code and link');
  assert.equal(C.plain(null), '');
});

test('summarizeSteps: tools, time, errors and the running step', () => {
  const s = C.summarizeSteps([
    { kind: 'think', status: 'ok', label: 'Thinking', ms: 1200 },
    { kind: 'tool', status: 'ok', label: 'Create page', ms: 3400 },
    { kind: 'tool', status: 'error', label: 'Publish', ms: 100 },
    { kind: 'tool', status: 'running', label: 'Check SEO' },
    null, 'x',
  ]);
  assert.deepEqual(s, { count: 4, tools: 3, ms: 4700, running: 'Check SEO', errors: 1 });
  assert.deepEqual(C.summarizeSteps(undefined), { count: 0, tools: 0, ms: 0, running: '', errors: 0 });
  assert.deepEqual(C.summarizeSteps('nope'), { count: 0, tools: 0, ms: 0, running: '', errors: 0 });
});

test('seconds / fill / revealStep', () => {
  assert.equal(C.seconds(0), 1);
  assert.equal(C.seconds(499), 1);
  assert.equal(C.seconds(4700), 5);
  assert.equal(C.seconds('x'), 1);
  assert.equal(C.fill('%d steps done', 3), '3 steps done');
  assert.equal(C.fill(undefined, 3), '');
  assert.equal(C.revealStep(10), 2);
  assert.equal(C.revealStep(1100), 10);
  assert.equal(C.revealStep(0), 2);
});

test('nextPollDelay: fast while running, slower later, 8 s in a hidden tab, stops when idle, backs off on errors', () => {
  assert.equal(C.nextPollDelay({ active: true, tries: 0 }), 1500);
  assert.equal(C.nextPollDelay({ active: true, tries: 39 }), 1500);
  assert.equal(C.nextPollDelay({ active: true, tries: 40 }), 3000);
  assert.equal(C.nextPollDelay({ active: true, hidden: true, tries: 3 }), 8000);
  assert.equal(C.nextPollDelay({ active: false, tries: 0 }), 0);
  assert.equal(C.nextPollDelay({ active: false, hidden: true }), 0);
  assert.equal(C.nextPollDelay({ active: true, tries: 401 }), 0);
  assert.deepEqual([1, 2, 3, 4, 5, 9].map((e) => C.nextPollDelay({ errors: e })), [2500, 5000, 10000, 20000, 30000, 30000]);
  assert.equal(C.nextPollDelay(), 0);
});

test('messageSig changes with anything the row shows, and only then', () => {
  const m = { id: '1', role: 'agent', text: 'hi', cards: [{ ok: true }], proposal: { status: 'pending', items: [] }, undo: 'available', steps: [{ label: 'a' }] };
  const same = JSON.parse(JSON.stringify(m));
  assert.equal(C.messageSig(m), C.messageSig(same));
  for (const edit of [
    (x) => { x.text = 'hi!'; }, (x) => { x.cards[0].ok = false; }, (x) => { x.proposal.status = 'approved'; },
    (x) => { x.undo = ''; }, (x) => { x.steps[0].label = 'b'; }, (x) => { x.role = 'owner'; },
  ]) {
    const y = JSON.parse(JSON.stringify(m));
    edit(y);
    assert.notEqual(C.messageSig(m), C.messageSig(y));
  }
  assert.equal(C.messageSig(null), '');
});

test('pendingResolved: the optimistic bubble goes away once the server shows the message', () => {
  const o = (text) => ({ role: 'owner', text });
  const a = (text) => ({ role: 'agent', text });
  assert.equal(C.pendingResolved([o('x'), a('y')], null), false);
  assert.equal(C.pendingResolved([o('x'), a('y')], { text: 'new', ownersBefore: 1 }), false);
  assert.equal(C.pendingResolved([o('x'), a('y'), o('new')], { text: 'new', ownersBefore: 1 }), true);
  // history capped by the server: the owner count does not grow, the text matches
  assert.equal(C.pendingResolved([o('new'), a('y')], { text: ' new ', ownersBefore: 1 }), true);
  assert.equal(C.pendingResolved([], { text: 'new', ownersBefore: 0 }), false);
});

test('answerArrived: only when nothing runs and Mani spoke last', () => {
  assert.equal(C.answerArrived([{ role: 'owner' }, { role: 'agent' }], false), true);
  assert.equal(C.answerArrived([{ role: 'owner' }, { role: 'agent' }], true), false);
  assert.equal(C.answerArrived([{ role: 'agent' }, { role: 'owner' }], false), false);
  assert.equal(C.answerArrived([], false), false);
});

test('canSend: text needed, within the limit, not busy, credit left', () => {
  assert.equal(C.canSend({ text: 'hi' }), true);
  assert.equal(C.canSend({ text: '   ' }), false);
  assert.equal(C.canSend({ text: 'x'.repeat(C.MAX_LEN) }), true);
  assert.equal(C.canSend({ text: 'x'.repeat(C.MAX_LEN + 1) }), false);
  assert.equal(C.canSend({ text: 'hi', sending: true }), false);
  assert.equal(C.canSend({ text: 'hi', running: true }), false);
  assert.equal(C.canSend({ text: 'hi', noCredit: true }), false);
  assert.equal(C.canSend(), false);
});
