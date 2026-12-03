// TEST ONLY. Reads are filtered with the same allowlist as writes; edit round trip; own drafts of a contributor.
// Run:  test-up.sh && wp eval-file tests/seed.php && node tests/e2e/content-read-sanitise.e2e.mjs ; test-down.sh
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const HOST = '127.0.0.1', PORT = 8081;
const seed = JSON.parse(fs.readFileSync('/tmp/f6a-seed.json', 'utf8'));
const SECRET = seed._secret, SITE = seed._site_id;
const P = '/webruno/v1/content/';

let pass = 0, fail = 0;
const ok = (c, label, extra = '') => { if (c) { pass++; console.log('ok   ' + label); } else { fail++; console.log('FAIL ' + label + ' ' + extra); } };

const ru = (s) => encodeURIComponent(String(s)).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const cq = (q) => Object.keys(q).filter((k) => k !== 'rest_route').sort().map((k) => `${ru(k)}=${ru(q[k])}`).join('&');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const sign = (secret, m, route, q, ts, nonce, body) =>
    crypto.createHmac('sha256', secret).update([m.toUpperCase(), route, cq(q), ts, nonce, sha(body)].join('\n')).digest('hex');

const wp = (...a) => { try { return execFileSync('flock', ['-w', '180', '/tmp/heavy.lock', 'nice', '-n', '10', '/home/wordpress/bin/wp', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return String(e.stdout || ''); } };
const wpPhp = (code) => wp('eval', code);
const setOpt = (k, v) => wp('option', 'update', k, String(v));
const useUser = (id) => setOpt('webruno_crm_content_user_id', id);
const setRead = (v) => setOpt('webruno_crm_content_read', v);
const setWrite = (v) => setOpt('webruno_crm_content_write', v);

const bodies = [];
function call(o = {}) {
    const method = o.method || 'GET', route = o.route || P + 'site';
    const q = o.query || {};
    const body = o.json !== undefined ? JSON.stringify(o.json) : (o.body || '');
    const ts = String(Math.floor(Date.now() / 1000));
    const nonce = o.nonce || crypto.randomBytes(16).toString('hex');
    const sig = o.sig || sign(SECRET, method, route, q, ts, nonce, o.signBody !== undefined ? o.signBody : body);
    const raw = 'rest_route=' + ru(route) + Object.keys(q).sort().map((k) => `&${ru(k)}=${ru(q[k])}`).join('');
    const headers = { 'X-Webruno-Site': SITE, 'X-Webruno-Timestamp': ts, 'X-Webruno-Nonce': nonce, 'X-Webruno-Signature': sig };
    if (body) { headers['Content-Type'] = o.ct || 'application/json'; headers['Content-Length'] = Buffer.byteLength(body); }
    return new Promise((resolve) => {
        const r = http.request({ host: HOST, port: PORT, path: '/?' + raw, method, headers }, (res) => {
            let d = ''; res.on('data', (c) => d += c); res.on('end', () => { bodies.push(d); let j = null; try { j = JSON.parse(d); } catch (e) { /* not json */ } resolve({ status: res.statusCode, json: j, text: d }); });
        });
        r.on('error', (e) => resolve({ status: 0, json: null, text: String(e) }));
        if (body) r.write(body);
        r.end();
    });
}
const get = (id) => call({ route: P + 'posts/' + id });
const created = [];
const mk = async (json) => { const r = await call({ method: 'POST', route: P + 'posts', json }); if (r.json && r.json.id) created.push(r.json.id); return r; };

const insert = (type, status, author, title, content) => {
    const b = Buffer.from(JSON.stringify({ post_type: type, post_status: status, post_author: author, post_title: title, post_content: content })).toString('base64');
    const id = Number(wpPhp(`$a = json_decode(base64_decode('${b}'), true); $id = wp_insert_post(wp_slash($a)); update_post_meta($id, '_f6a_seed', '1'); echo $id;`).trim());
    created.push(id);
    return id;
};
const stored = (id) => wpPhp(`echo base64_encode(get_post(${id})->post_content);`).trim();
useUser(1); setRead(1); setWrite(1);

// hostile markup stored without kses (WP-CLI)
const bad = '<!-- wp:html -->\n<p onclick="x()">KEEP</p><script>alert(1)</script><iframe src="https://evil.example"></iframe><a href="javascript:alert(2)">L</a><img src="x" onerror="alert(3)">\n<!-- /wp:html --><style>p{}</style><script>unclosed';
const h = insert('post', 'publish', 1, 'SAN <script>alert(4)</script>title', bad);
let g = await get(h);
ok(g.status === 200 && !/<script|<iframe|<style|onclick|onerror|javascript:|alert\([134]\)|unclosed/i.test(g.json.content + g.json.title + g.json.excerpt), 'read: hostile markup removed from content, title and excerpt', g.text.slice(0, 300));
ok(g.json.content.includes('KEEP') && g.json.content.includes('<!-- wp:html -->') && g.json.content_filtered === true, 'read: text and block comments kept, content_filtered true');

const nav = insert('wp_navigation', 'publish', 1, 'SAN nav', '<svg viewbox="0 0 1 1" onload="x()"><path d="M0 0"></path></svg><script>alert(5)</script>');
g = await get(nav);
ok(g.status === 200 && g.json.content.includes('<path') && !/script|onload|alert/i.test(g.json.content), 'read: block navigation keeps SVG, drops scripts', g.text.slice(0, 300));

// edit round trip: what is read can be written back unchanged
const rich = [
    '<!-- wp:heading {"level":3} -->\n<h3 class="wp-block-heading">سلام &amp; Tom & Jerry 3 > 2</h3>\n<!-- /wp:heading -->',
    '<!-- wp:group {"style":{"spacing":{"padding":{"top":"10px"}}},"layout":{"type":"constrained"}} -->\n<div class="wp-block-group" style="padding-top:10px"><!-- wp:paragraph -->\n<p><a href="https://example.com/?a=1&amp;b=2" target="_blank" rel="noreferrer noopener">link</a><br>&lt;script&gt; as text</p>\n<!-- /wp:paragraph --></div>\n<!-- /wp:group -->',
    '<!-- wp:image {"id":5,"sizeSlug":"large"} -->\n<figure class="wp-block-image size-large"><img src="https://example.com/a.png" alt="" class="wp-image-5"/></figure>\n<!-- /wp:image -->',
    '<!-- wp:separator -->\n<hr class="wp-block-separator has-alpha-channel-opacity"/>\n<!-- /wp:separator -->',
].join('\n\n');
let r = await mk({ title: 'SAN round trip', content: rich });
const id = r.json.id;
const a = await get(id); const s1 = stored(id);
r = await call({ method: 'POST', route: P + 'posts/' + id, json: { content: a.json.content, expected_modified_gmt: a.json.modified_gmt } });
const b = await get(id);
ok(r.status === 200, 'round trip: write back accepted', r.status + ' ' + r.text.slice(0, 200));
ok(a.json.content === b.json.content && stored(id) === s1 && a.json.content_filtered === false, 'round trip: read and stored content are identical after writing back', a.json.content);
ok((rich.match(/<!-- \/?wp:[^>]*-->/g)).every((c) => b.json.content.includes(c)), 'round trip: Gutenberg block comments untouched');

// contributor: own drafts and pending only
const c = seed.contributor;
const own = insert('post', 'draft', c, 'SAN own draft', 'own');
const ownP = insert('post', 'pending', c, 'SAN own pending', 'own');
const other = insert('post', 'draft', 1, 'SAN other draft', 'OTHER-SECRET');
const otherP = insert('post', 'pending', 1, 'SAN other pending', 'OTHER-SECRET');
useUser(c);
const list = async (query) => (await call({ route: P + 'posts', query: { per_page: '50', ...query } })).json;
for (const q of [{}, { status: 'draft' }, { status: 'pending' }, { search: 'SAN' }]) {
    const l = await list(q);
    const ids = l.items.map((i) => i.id);
    ok(!ids.includes(other) && !ids.includes(otherP) && l.items.every((i) => !['draft', 'pending'].includes(i.status) || ![other, otherP].includes(i.id)) && l.total === l.items.length, 'contributor list ' + JSON.stringify(q) + ': no foreign draft, total matches', JSON.stringify(ids) + ' total ' + l.total);
}
ok((await list({ status: 'draft' })).items.some((i) => i.id === own), 'contributor: own draft listed');
ok((await list({ status: 'pending' })).items.some((i) => i.id === ownP), 'contributor: own pending listed');
ok((await get(own)).status === 200, 'contributor: own draft readable');
for (const x of [other, otherP]) { g = await get(x); ok(g.status === 403 && !g.text.includes('OTHER-SECRET'), 'contributor: foreign item refused', g.status); }
useUser(seed.subscriber);
ok(((await list({ status: 'draft' })).items || []).length === 0, 'subscriber: no drafts');

useUser(1); setRead(0); setWrite(0);
for (const x of created) wp('post', 'delete', String(x), '--force');
console.log(`\n${pass + fail} checks, ${fail} failed`);
process.exit(fail ? 1 : 0);
