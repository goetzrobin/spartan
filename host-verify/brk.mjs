import { readFileSync } from 'node:fs';
import http from 'node:http';
import { chromium } from 'playwright';
// expected: after start | after the change (a, b -> p-8, empty -> null) ; hydration: the server renders b = p-1, the client starts with p-8
const want = {
	init: 'p-9',
	decorator: 'p-1|p-8',
	laterDefault: 'p-1|p-8?',
	laterOnPush: 'p-1|p-8?',
	internal: 'p-1|p-8',
	two: 'p-2|p-2',
	hostDirective: 'p-5|p-5',
	inherit: 'p-3|p-3',
	emptied: 'm-1 p-1|m-1',
	emptiedPx: 'p-1 px-3|px-3',
	dynThenFixed: 'p-6|p-6',
	sameStatic: 'p-1|p-1',
	sameProp: 'p-1|p-1',
	sameMap: 'p-1|p-1',
	noConsumer: 'p-1|p-8',
	conflict: 'p-2|p-2',
	third: '?',
	read: 'm-1 p-6',
	i18n: 'p-2',
	i18nInner: 'p-2',
	svg: 'm-1 p-1|m-1 p-8',
	emulated: 'p-2',
	shadow: 'p-2',
	created: 'keep p-2',
	deferIn: 'm-1 p-1|m-1 p-8',
	deferFixed: 'p-2',
};
const runs = [
	['classes', 'patch'],
	['keep', 'wrap'],
	['mixed', 'wrap'],
	['packed', 'wrap'],
	['host', 'patch'],
	['hostfix', 'wrap'],
];
const s = http
	.createServer((q, r) => {
		if (pages[q.url]) return r.writeHead(200, { 'content-type': 'text/html' }).end(pages[q.url]);
		try {
			const f = readFileSync('dist' + q.url);
			r.writeHead(200, { 'content-type': 'text/javascript' }).end(f);
		} catch {
			r.writeHead(404).end();
		}
	})
	.listen(0);
const pages = {};
const b = await chromium.launch();
const table = {};
for (const hydrate of [false, true])
	for (const [v, mode] of runs) {
		const name = `${v === 'classes' ? 'current' : v + '-' + mode}`;
		let html = '<!doctype html><html><head></head><body><app-root></app-root></body></html>';
		globalThis.__mode = mode;
		globalThis.__noShadow = true;
		globalThis.__tone = 'p-1';
		if (hydrate) {
			const { render } = await import(`./dist/brk-${v}-ssr/main.mjs?${mode}`);
			html = await render('<html><head></head><body><app-root></app-root></body></html>');
			const leaks = [...html.matchAll(/~hlm|brn-class/g)].length;
			const server = {};
			for (const m of html.matchAll(/<\w+[^>]*\bid="(\w+)"[^>]*>/g))
				server[m[1]] = (m[0].match(/ class="([^"]*)"/)?.[1] ?? '').split(' ').filter(Boolean).sort().join(' ');
			console.log(
				'SSR',
				name,
				'ngh',
				/ngh=/.test(html),
				'skip',
				/ngskiphydration/i.test(html),
				'sep',
				html.includes('\uE000'),
				'marker/source in html:',
				leaks,
				'noConsumer',
				server.noConsumer,
				'conflict',
				server.conflict,
				'deferIn',
				server.deferIn,
				'two',
				server.two,
			);
		}
		pages['/' + name + hydrate] = html.replace(
			'</body>',
			`<script>__mode='${mode}';__hydrate=${hydrate};__tone='${hydrate ? 'p-8' : 'p-1'}';__noShadow=${hydrate}</script><script type=module src=/brk-${v}/main.mjs></script></body>`,
		);
		const p = await b.newPage();
		p.on('pageerror', (e) => console.log(name, 'ERROR', e.message.slice(0, 200)));
		p.on(
			'console',
			(m) => m.type() !== 'log' && !/404/.test(m.text()) && console.log(name, m.type(), m.text().slice(0, 200)),
		);
		await p.goto(`http://127.0.0.1:${s.address().port}/${name}${hydrate}`);
		await p
			.waitForFunction(() => globalThis.__ready, null, { timeout: 8000 })
			.catch(() => console.log(name, 'not ready'));
		if (hydrate) {
			const r = await p.evaluate(() => document.getElementById('deferIn')?.getAttribute('class'));
			(table['hydrate: deferIn before trigger'] ??= {})[name] = r;
			await p.click('#deferred', { force: true }).catch(() => {});
			await p.evaluate(() =>
				document.getElementById('deferred')?.dispatchEvent(new MouseEvent('click', { bubbles: true })),
			);
		}
		await p.waitForTimeout(300);
		if (!hydrate) await p.evaluate(() => __cmp.create());
		const get = () =>
			p.evaluate(
				(ids) =>
					Object.fromEntries(
						ids.map((i) => [
							i,
							document.getElementById(i)
								? (document.getElementById(i).getAttribute('class') ?? '').split(/\s+/).filter(Boolean).sort().join(' ')
								: 'MISSING',
						]),
					),
				Object.keys(want),
			);
		const before = await get();
		const extra = await p.evaluate(() => {
			const all = [...document.querySelectorAll('*')].flatMap((e) => [
				e,
				...(e.shadowRoot?.querySelectorAll('*') ?? []),
			]);
			return {
				leak: all.filter(
					(e) =>
						(e.getAttribute('class') ?? '').includes('~hlm') ||
						e.getAttributeNames().some((n) => n.startsWith('brn-class')),
				).length,
				token: document.getElementById('read')?.dataset.token,
				shadowInner: document.getElementById('shadow')?.shadowRoot?.querySelector('b')?.className,
			};
		});
		await p.evaluate(() => {
			__later.forEach((l) => (l.tone = 'p-8'));
			__internal.forEach((l) => l.tone.set('p-8'));
			__cmp.s.set({ a: 'p-8', b: 'p-8', empty: null });
		});
		await p.waitForTimeout(100);
		const after = await get();
		for (const k of Object.keys(want)) {
			const [w1, w2 = w1] = want[k].split('|');
			const e1 = hydrate && ['decorator', 'noConsumer', 'svg', 'deferIn'].includes(k) ? w2 : w1;
			const got = before[k] + (after[k] !== before[k] ? ' -> ' + after[k] : '');
			const ok = w1 === '?' || (before[k] === e1 && (after[k] === w2 || w2.endsWith('?')));
			if (!(hydrate && ['created', 'shadow'].includes(k)))
				(table[(hydrate ? 'hydrate: ' : '') + k] ??= {})[name] = (ok ? '' : 'FAIL ') + got;
		}
		for (const [k, x] of Object.entries(extra)) (table[(hydrate ? 'hydrate: ' : '') + k] ??= {})[name] = x;
		await p.close();
	}
for (const [k, r] of Object.entries(table)) {
	const vals = Object.values(r);
	const same = vals.every((x) => x === vals[0]);
	if (same && !String(vals[0]).includes('FAIL')) console.log(k.padEnd(34), 'all:', vals[0]);
	else
		console.log(
			k.padEnd(34),
			Object.entries(r)
				.map(([n, x]) => `${n}: ${x}`)
				.join('  |  '),
		);
}
await b.close();
s.close();
