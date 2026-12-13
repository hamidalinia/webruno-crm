/**
 * Webruno Mani: pure helpers for the chat screen (no DOM, no network).
 * Loaded before mani.js in wp-admin; the same file is imported by the tests (node --test).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.WebrunoManiCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_LEN = 3000;
  var INLINE_RE = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  var LIST_RE = /^\s*(?:[-*•]|([0-9۰-۹]+)[.)])\s+(.*)$/;
  var HEAD_RE = /^#{1,6}\s+(.*)$/;

  /** Only plain http(s) links without credentials may become links. */
  function safeHref(u) {
    try {
      var x = new URL(String(u));
      if ((x.protocol !== 'https:' && x.protocol !== 'http:') || x.username || x.password) return '';
      return x.href;
    } catch (e) {
      return '';
    }
  }

  /** One line -> tokens: text, bold, code, link. Nothing here ever becomes HTML. */
  function inline(line) {
    var out = [], last = 0, m, href;
    INLINE_RE.lastIndex = 0;
    while ((m = INLINE_RE.exec(line))) {
      if (m.index > last) out.push({ t: 'text', v: line.slice(last, m.index) });
      if (m[1]) out.push({ t: 'code', v: m[1] });
      else if (m[2]) out.push({ t: 'bold', v: m[2] });
      else {
        href = safeHref(m[4]);
        out.push(href ? { t: 'link', v: m[3], href: href } : { t: 'text', v: m[0] });
      }
      last = m.index + m[0].length;
    }
    if (last < line.length) out.push({ t: 'text', v: line.slice(last) });
    return out;
  }

  /** Text -> blocks (p, h, li, gap). Leading/trailing gaps are dropped and gap runs collapse into one. */
  function blocks(text) {
    var out = [];
    String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n').forEach(function (line) {
      var li = LIST_RE.exec(line), h = HEAD_RE.exec(line);
      if (li) out.push({ type: 'li', marker: li[1] ? li[1] + '.' : '•', tokens: inline(li[2]) });
      else if (h) out.push({ type: 'h', tokens: inline(h[1]) });
      else if (!line.trim()) {
        if (out.length && out[out.length - 1].type !== 'gap') out.push({ type: 'gap' });
      } else out.push({ type: 'p', tokens: inline(line) });
    });
    while (out.length && out[out.length - 1].type === 'gap') out.pop();
    return out;
  }

  /** Plain text of a message without markdown marks (clipboard, screen readers). */
  function plain(text) {
    return String(text == null ? '' : text)
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[*`]/g, '')
      .replace(/^#{1,6}\s+/gm, '')
      .trim();
  }

  /** What the "work" header of an answer says: how many tools ran, how long it took, which step is running. */
  function summarizeSteps(steps) {
    var list = Array.isArray(steps) ? steps : [], r = { count: 0, tools: 0, ms: 0, running: '', errors: 0 };
    list.forEach(function (s) {
      if (!s || typeof s !== 'object') return;
      r.count++;
      if (s.kind === 'tool') r.tools++;
      r.ms += Number(s.ms) || 0;
      if (s.status === 'error') r.errors++;
      if (s.status === 'running') r.running = String(s.label || r.running);
    });
    return r;
  }

  function seconds(ms) {
    return Math.max(1, Math.round((Number(ms) || 0) / 1000));
  }

  /** "%d steps done" with the number put in. */
  function fill(tpl, n) {
    return String(tpl == null ? '' : tpl).replace('%d', String(n));
  }

  /** How many more characters the typing effect reveals per tick (about 110 ticks for any length). */
  function revealStep(total) {
    return Math.max(2, Math.ceil((Number(total) || 0) / 110));
  }

  /**
   * Milliseconds until the next poll, 0 = stop polling (nothing is running or awaited).
   * o: { active: an answer is running or awaited, hidden: tab not visible, errors: failures in a row, tries }
   */
  function nextPollDelay(o) {
    o = o || {};
    var errors = Math.min(Number(o.errors) || 0, 5), tries = Number(o.tries) || 0;
    if (errors) return Math.min(30000, 2500 * Math.pow(2, errors - 1));
    if (!o.active || tries > 400) return 0;
    if (o.hidden) return 8000;
    return tries < 40 ? 1500 : 3000;
  }

  /** Change detection for one message: the row is rebuilt only when this string changes. */
  function messageSig(m) {
    if (!m) return '';
    return JSON.stringify([m.role, m.text, m.cards || [], m.proposal || null, m.undo || '', m.steps || []]);
  }

  function lastOwnerText(messages) {
    for (var i = (messages || []).length - 1; i >= 0; i--) if (messages[i] && messages[i].role === 'owner') return String(messages[i].text || '').trim();
    return null;
  }

  /** The optimistic bubble can go once the server list shows the message (one more owner message, or the same text last). */
  function pendingResolved(messages, pending) {
    if (!pending) return false;
    var owners = (messages || []).filter(function (m) { return m && m.role === 'owner'; }).length;
    return owners > pending.ownersBefore || lastOwnerText(messages) === String(pending.text || '').trim();
  }

  /** Is the answer to the last message in? (last message is from Mani and nothing is running) */
  function answerArrived(messages, running) {
    var last = (messages || [])[(messages || []).length - 1];
    return !running && !!last && last.role === 'agent';
  }

  /** Can the send button work right now? */
  function canSend(s) {
    s = s || {};
    var t = String(s.text || '').trim();
    return !!t && t.length <= MAX_LEN && !s.sending && !s.running && !s.noCredit;
  }

  return {
    MAX_LEN: MAX_LEN, safeHref: safeHref, inline: inline, blocks: blocks, plain: plain, summarizeSteps: summarizeSteps,
    seconds: seconds, fill: fill, revealStep: revealStep, nextPollDelay: nextPollDelay, messageSig: messageSig,
    pendingResolved: pendingResolved, answerArrived: answerArrived, canSend: canSend,
  };
});
