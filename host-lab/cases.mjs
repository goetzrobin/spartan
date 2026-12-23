// One check per correctness case. A check passes when the wanted p-* class is the only one on the element.
import { readFileSync } from 'node:fs';
import http from 'node:http';
import { chromium } from 'playwright';
const variants = process.argv.slice(2).length ? process.argv.slice(2) : ['plain', 'current', 'lean', 'tnode', 'core'];
const s = http
	.createServer((q, r) => {
		const u = q.url.split('#')[0];
		if (u.endsWith('.html'))
			return r
				.writeHead(200, { 'content-type': 'text/html' })
				.end(`<!doctype html><app-root></app-root><script type=module src=/cases-${u.slice(1, -5)}/main.mjs></script>`);
		try {
			const b = readFileSync('dist' + u);
			r.writeHead(200, { 'content-type': 'text/javascript' }).end(b);
		} catch {
			r.writeHead(404).end();
		}
	})
	.listen(0);
const browser = await chromium.launch();
const table = {};
for (const v of variants) {
	const p = await browser.newPage();
	const errors = [];
	p.on('pageerror', (e) => errors.push(e.message));
	await p.goto(`http://127.0.0.1:${s.address().port}/${v}.html`);
	await p.waitForFunction(() => globalThis.__ready);
	await p.waitForTimeout(50);
	const get = (id) =>
		p.evaluate(
			(i) =>
				(document.getElementById(i)?.getAttribute('class') ?? 'MISSING')
					.split(' ')
					.filter((c) => c && !c.startsWith('_'))
					.sort()
					.join(' '),
			id,
		);
	const T = (name, got, want) => ((table[name] ??= {})[v] = got === want ? 'ok' : `FAIL(${got})`);
	const settle = () => p.waitForTimeout(40);
	const first = {};
	for (const id of ['map', 'prop', 'propStatic', 'ngClass', 'dynamic', 'dynamicConsumer', 'loop2'])
		first[id] = await get(id);
	T('consumer class', await get('static'), 'm-1 p-2');
	T('two directives', await get('two'), 'p-6');
	T('host directive < directive', await get('outer'), 'p-6');
	T('host directive + consumer', await get('outerConsumer'), 'p-2');
	T('partial: px-2 against p-4', await get('partial'), 'p-4 px-2');
	T('svg', await get('svg'), 'p-2');
	T('host [class] of another directive, consumer [class.x] on from the start', await get('brainFirst'), 'p-2');
	T('[class] string order', await get('mapOrder'), 'p-2');
	await p.evaluate(() => __cases.on.set(true));
	await settle();
	const on = {};
	for (const id of Object.keys(first)) on[id] = await get(id);
	T('same, consumer class turned on later', await get('brain'), 'p-2');
	await p.evaluate(() => __cases.on.set(false));
	await settle();
	const off = {};
	for (const id of Object.keys(first)) off[id] = await get(id);
	const tri = (n, id, a, b) => T(n, [first[id], on[id], off[id]].join(' > '), [a, b, a].join(' > '));
	tri('[class] on/off', 'map', 'p-4', 'p-2');
	tri('[class.x] on/off', 'prop', 'p-4', 'p-2');
	tri('[class.x] over class', 'propStatic', 'p-2', 'p-3');
	tri('NgClass on/off', 'ngClass', 'p-4', 'p-2');
	tri('signal source', 'dynamic', 'm-1 p-4', 'm-1 p-8');
	tri('signal source + consumer', 'dynamicConsumer', 'p-2', 'p-2');
	tri('third element of a loop', 'loop2', 'p-2', 'p-3');
	const before = await get('rla');
	await p.evaluate(() => __cases.router.navigateByUrl('/x'));
	await settle();
	const active = await get('rla');
	await p.evaluate(() => __cases.router.navigateByUrl('/y'));
	await settle();
	T('RouterLinkActive', [before, active, await get('rla')].join(' > '), 'p-4 > p-2 > p-4');
	await p.evaluate(() => document.getElementById('outside').classList.add('p-2'));
	await settle();
	const added = await get('outside');
	await p.evaluate(() => document.getElementById('outside').classList.remove('p-2'));
	await settle();
	T('classList.add outside', added, 'm-1 p-2');
	T('classList.remove outside', await get('outside'), 'm-1 p-4');
	await p.evaluate(() => (document.getElementById('replace').className = 'm-2'));
	await settle();
	T('className = outside', await get('replace'), 'm-2 p-4');
	await p.evaluate(() => __cases.show.set(true));
	await settle();
	const during = await get('enter');
	await p.waitForTimeout(300);
	T('animate.enter during', during, 'enter p-2');
	T('animate.enter after', await get('enter'), 'p-4');
	T('no page errors', errors.join('|'), '');
	await p.close();
}
const w = Math.max(...Object.keys(table).map((k) => k.length)) + 1;
for (const [k, r] of Object.entries(table)) console.log(k.padEnd(w), variants.map((v) => `${v}:${r[v]}`).join('  '));
await browser.close();
s.close();
