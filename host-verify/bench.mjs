// node bench.mjs [rounds] [n,n] [variants]   Fresh page per sample, variants interleaved in each round, median and IQR.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import { chromium } from 'playwright';
const rounds = +(process.argv[2] ?? 9);
const sizes = (process.argv[3] ?? '1000,10000').split(',').map(Number);
const variants = (process.argv[4] ?? 'plain,current,lean,tnode,core').split(',');
const rows = (w, n) => ({
	statics: w === 'static' ? Array.from({ length: n / 4 }, (_, i) => i) : [],
	dynamics: w === 'dynamic' ? Array.from({ length: n }, (_, i) => i) : [],
});
const shell = (v, body = '<app-root></app-root>') =>
	`<!doctype html><html><head><link rel="stylesheet" href="/bench.css"></head><body>${body}<script type="module" src="/${v}/main.mjs"></script></body></html>`;
const pages = new Map();
const ssrMs = {};
for (const v of variants) {
	pages.set(`/${v}.html`, shell(v));
	const { render } = await import(`./dist/${v}-ssr/main.mjs`);
	for (const w of ['static', 'dynamic'])
		for (const n of sizes) {
			const times = [];
			let html;
			for (let i = 0; i < 7; i++) {
				const t = performance.now();
				html = await render(shell(v), rows(w, n));
				times.push(performance.now() - t);
			}
			ssrMs[`${v}/${w}/${n}`] = times.sort((a, b) => a - b)[3];
			pages.set(`/${v}-${w}-${n}.html`, html);
		}
}
const server = http
	.createServer((q, s) => {
		const p = pages.get(q.url);
		if (p) return s.writeHead(200, { 'content-type': 'text/html' }).end(p);
		const f = `dist${q.url}`;
		if (!existsSync(f)) return s.writeHead(404).end();
		s.writeHead(200, { 'content-type': f.endsWith('.css') ? 'text/css' : 'text/javascript' }).end(readFileSync(f));
	})
	.listen(0);
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const samples = {};
const loads = [os.loadavg()[0]];
const add = (k, m) => {
	for (const [f, x] of Object.entries(m)) ((samples[k] ??= {})[f] ??= []).push(x);
};
async function measure(page, cdp, fn, arg) {
	const get = async () =>
		Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
	const a = await get();
	// In a page task: CDP does not count the script that Runtime.evaluate runs itself in ScriptDuration
	await page.evaluate(fn, arg);
	const sync = await page.evaluate(() => new Promise((r) => setTimeout(async () => r(await __op()))));
	await page.evaluate(
		() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r)))),
	);
	const b = await get();
	const d = (k) => (b[k] - a[k]) * 1000;
	return {
		sync,
		script: d('ScriptDuration'),
		style: d('RecalcStyleDuration'),
		layout: d('LayoutDuration'),
		total: d('TaskDuration'),
	};
}
const open = async (url) => {
	const context = await browser.newContext();
	const page = await context.newPage();
	page.on('pageerror', (e) => console.error(url, e.message));
	const cdp = await context.newCDPSession(page);
	await cdp.send('Performance.enable');
	await page.addInitScript(() => {
		globalThis.__transitions = 0;
		addEventListener('transitionrun', () => globalThis.__transitions++, true);
	});
	await page.goto(origin + url, { waitUntil: 'load' });
	return { context, page, cdp };
};
const op = (f) =>
	`globalThis.__op=async()=>{const t=performance.now();${f};__tick();await 0;await 0;return performance.now()-t};0`;
{
	const { context, page, cdp } = await open(`/${variants[0]}.html`);
	const m = await measure(page, cdp, () => {
		globalThis.__op = async () => {
			const t = performance.now();
			while (performance.now() - t < 50);
			return 50;
		};
	});
	console.log('self-check: a 50 ms spin measures as script', m.script.toFixed(1), 'total', m.total.toFixed(1));
	if (m.script < 45 || m.script > 70) throw new Error('the script clock is wrong');
	await context.close();
}
for (let r = 0; r < rounds + 1; r++) {
	for (const n of sizes)
		for (const w of ['static', 'dynamic'])
			for (const v of r % 2 ? variants : [...variants].reverse()) {
				const key = `${w}/${n}/${v}`;
				{
					const { context, page, cdp } = await open(`/${v}.html`);
					await page.evaluate(() => __start());
					const set = `__app.${w === 'static' ? 'statics' : 'dynamics'}.set(Array.from({length:${w === 'static' ? n / 4 : n}},(_,i)=>i))`;
					const first = await measure(page, cdp, op(set));
					const updates = [];
					for (let i = 0; i < 4; i++) updates.push(await measure(page, cdp, op('__app.on.update(x=>!x)')));
					if (r > 0) {
						add(`create/${key}`, first);
						for (const u of updates.slice(1)) add(`update/${key}`, u);
					}
					await context.close();
				}
				{
					const { context, page, cdp } = await open(`/${v}-${w}-${n}.html`);
					const m = await measure(
						page,
						cdp,
						(init) => {
							globalThis.__initial = init;
							globalThis.__op = __start;
						},
						rows(w, n),
					);
					m.transitions = await page.evaluate(() => __transitions);
					if (r > 0) add(`hydrate/${key}`, m);
					await context.close();
				}
			}
	loads.push(os.loadavg()[0]);
	console.error('round', r, 'load', os.loadavg()[0].toFixed(1));
}
await browser.close();
server.close();
const q = (a, p) => {
	const s = [...a].sort((x, y) => x - y);
	return s[Math.min(s.length - 1, Math.floor(p * s.length))];
};
const out = {};
for (const [k, f] of Object.entries(samples))
	out[k] = Object.fromEntries(
		Object.entries(f).map(([m, a]) => [
			m,
			{ median: +q(a, 0.5).toFixed(2), p25: +q(a, 0.25).toFixed(2), p75: +q(a, 0.75).toFixed(2), n: a.length },
		]),
	);
writeFileSync(process.env.OUT ?? 'results.json', JSON.stringify({ rounds, loads, ssrMs, out }, null, 1));
for (const opn of ['create', 'update', 'hydrate'])
	for (const w of ['static', 'dynamic'])
		for (const n of sizes) {
			console.log(`\n${opn} ${w} ${n}`);
			for (const v of variants) {
				const o = out[`${opn}/${w}/${n}/${v}`];
				const c = (m) => `${m} ${String(o[m].median).padStart(7)} [${o[m].p25}-${o[m].p75}]`;
				console.log(
					v.padEnd(12),
					c('sync'),
					c('script'),
					c('style'),
					c('total'),
					o.transitions ? `transitions ${o.transitions.median}` : '',
					opn === 'create' ? `ssr ${ssrMs[`${v}/${w}/${n}`].toFixed(1)}` : '',
				);
			}
		}
console.log('load', loads.map((l) => l.toFixed(1)).join(' '));
process.exit(0);
