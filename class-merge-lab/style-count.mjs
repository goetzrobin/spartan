// Counts do not depend on machine load: style recalculations, elements in them, attribute mutations
import { existsSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import { chromium } from 'playwright';
const types = {
	html: 'text/html',
	js: 'text/javascript',
	mjs: 'text/javascript',
	css: 'text/css',
	json: 'application/json',
	svg: 'image/svg+xml',
};
const b = await chromium.launch();
for (const v of process.argv.slice(2)) {
	const root = `docs/${v}/analog/public`;
	const s = http
		.createServer((q, r) => {
			let f = root + decodeURIComponent(q.url.split('?')[0]);
			if (existsSync(f) && statSync(f).isDirectory()) f += '/index.html';
			if (!existsSync(f)) return r.writeHead(404).end();
			r.writeHead(200, { 'content-type': types[f.split('.').pop()] ?? 'application/octet-stream' }).end(
				readFileSync(f),
			);
		})
		.listen(0);
	const o = `http://127.0.0.1:${s.address().port}`;
	for (let i = 0; i < 3; i++) {
		const c = await b.newContext({ viewport: { width: 1280, height: 900 } });
		await c.route(
			(u) => u.origin !== o && u.protocol.startsWith('http'),
			(r) => r.abort(),
		);
		const p = await c.newPage();
		await p.addInitScript(() => {
			globalThis.__m = { class: 0, style: 0 };
			new MutationObserver((l) => l.forEach((x) => __m[x.attributeName]++)).observe(document, {
				attributes: true,
				attributeFilter: ['class', 'style'],
				subtree: true,
			});
		});
		await b.startTracing(p, { categories: ['devtools.timeline', 'blink'] });
		await p.goto(o + '/components/date-picker', { waitUntil: 'load' });
		await p.waitForLoadState('networkidle');
		await p.waitForTimeout(3000);
		const e = JSON.parse((await b.stopTracing()).toString()).traceEvents.filter(
			(x) => x.name === 'UpdateLayoutTree' && x.ph === 'X',
		);
		const m = await p.evaluate(() => __m);
		const els = e.map((x) => x.args.elementCount ?? x.args.data?.elementCount ?? 0);
		console.log(
			v,
			'recalcs',
			e.length,
			'elements',
			els.reduce((a, x) => a + x, 0),
			'largest',
			els
				.sort((x, y) => y - x)
				.slice(0, 6)
				.join(','),
			'style ms',
			(e.reduce((a, x) => a + x.dur, 0) / 1000).toFixed(0),
			'mutations',
			JSON.stringify(m),
		);
		await c.close();
	}
	s.close();
}
await b.close();
