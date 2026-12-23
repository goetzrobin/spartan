import { readFileSync } from 'node:fs';
import http from 'node:http';
import { chromium } from 'playwright';
const vs = ['current', 'leankeep', 'klate', 'kverify', 'keffect', 'kstring'];
const b = await chromium.launch();
const t = {};
const s = http
	.createServer((q, r) => {
		if (q.url.endsWith('.html'))
			return r
				.writeHead(200, { 'content-type': 'text/html' })
				.end(
					`<!doctype html><app-root></app-root><script type=module src=/late-${q.url.slice(1, -5)}/main.mjs></script>`,
				);
		try {
			r.writeHead(200, { 'content-type': 'text/javascript' }).end(readFileSync('dist' + q.url));
		} catch {
			r.end();
		}
	})
	.listen(0);
for (const v of vs) {
	const p = await b.newPage();
	p.on('pageerror', (e) => console.log(v, 'ERROR', e.message));
	p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(v, m.text().slice(0, 200)));
	await p.goto(`http://127.0.0.1:${s.address().port}/${v}.html`);
	await p.waitForFunction(() => globalThis.__ready);
	await p.waitForTimeout(50);
	const g = () =>
		p.evaluate(() =>
			Object.fromEntries(
				['input', 'init', 'ctor', 'service', 'branch', 'throws', 'dynamic']
					.map((i) => [i, (document.getElementById(i)?.getAttribute('class') ?? '').split(' ').sort().join(' ')])
					.concat([['seen in ngAfterViewInit', document.getElementById('measure').dataset.seen]]),
			),
		);
	const r = await g();
	await p.evaluate(() => __branch.tone.set('p-7'));
	await p.waitForTimeout(50);
	r['branch after signal change'] = (await g()).branch;
	for (const [k, x] of Object.entries(r)) (t[k] ??= {})[v] = x;
}
for (const [k, r] of Object.entries(t))
	console.log(k.padEnd(28), vs.map((v) => `${v}:${r[v] === r.current ? r[v] || "''" : `DIFF(${r[v]})`}`).join('  '));
await b.close();
s.close();
