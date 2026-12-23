// node docs-bench.mjs time [rounds] [throttle] | compare
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import { chromium } from 'playwright';
const mode = process.argv[2];
const rounds = +(process.argv[3] ?? 7);
const rate = +(process.argv[4] ?? 4);
const variants = process.env.V?.split(',') ?? ['issueday', 'current', 'notransition', 'lean'];
const types = {
	html: 'text/html',
	js: 'text/javascript',
	mjs: 'text/javascript',
	css: 'text/css',
	json: 'application/json',
	svg: 'image/svg+xml',
	woff2: 'font/woff2',
};
const servers = {};
const cache = new Map();
for (const v of variants) {
	const root = `docs/${v}/analog/public`;
	const s = http
		.createServer((q, r) => {
			let f = root + decodeURIComponent(q.url.split('?')[0]);
			if (existsSync(f) && statSync(f).isDirectory()) f += '/index.html';
			if (!existsSync(f)) return r.writeHead(404).end();
			if (!cache.has(f)) cache.set(f, readFileSync(f));
			r.writeHead(200, { 'content-type': types[f.split('.').pop()] ?? 'application/octet-stream' }).end(cache.get(f));
		})
		.listen(0);
	servers[v] = s;
}
const browser = await chromium.launch();
const visit = async (v, path, throttle) => {
	const origin = `http://127.0.0.1:${servers[v].address().port}`;
	const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	await context.route(
		(u) => u.origin !== origin && u.protocol.startsWith('http'),
		(r) => r.abort(),
	);
	const page = await context.newPage();
	const cdp = await context.newCDPSession(page);
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
	await cdp.send('Performance.enable');
	if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
	await page.addInitScript(() => {
		globalThis.__t = {};
		globalThis.__long = 0;
		addEventListener(
			'transitionrun',
			(e) => {
				__t[e.propertyName] = (__t[e.propertyName] ?? 0) + 1;
			},
			true,
		);
		new PerformanceObserver((l) => l.getEntries().forEach((e) => (__long += Math.max(0, e.duration - 50)))).observe({
			type: 'longtask',
			buffered: true,
		});
	});
	if (process.env.PROFILE) {
		await cdp.send('Profiler.enable');
		await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
		await cdp.send('Profiler.start');
	}
	await page.goto(origin + path, { waitUntil: 'load' });
	await page.waitForLoadState('networkidle');
	await page.waitForTimeout(throttle > 1 ? 1500 : 700);
	let js = 0;
	if (process.env.PROFILE) {
		const { profile } = await cdp.send('Profiler.stop');
		const name = new Map(profile.nodes.map((n) => [n.id, n.callFrame.functionName]));
		profile.samples.forEach((id, i) => {
			if (!['(idle)', '(program)', '(root)'].includes(name.get(id))) js += profile.timeDeltas[i] / 1000;
		});
	}
	const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value * 1000]));
	const d = await page.evaluate(() => ({
		t: __t,
		long: __long,
		stats: globalThis.__classStats,
		elements: document.querySelectorAll('body *').length,
		managed: [...document.querySelectorAll('*')].filter((e) => Object.hasOwn(e.classList, 'add')).length,
		classes: [...document.querySelectorAll('body *')].map(
			(e) => e.tagName + ' ' + (e.getAttribute('class') ?? '').split(/\s+/).filter(Boolean).sort().join(' '),
		),
	}));
	await context.close();
	return {
		js,
		script: m.ScriptDuration,
		style: m.RecalcStyleDuration,
		task: m.TaskDuration,
		transitions: Object.values(d.t).reduce((a, b) => a + b, 0),
		...d,
		errors,
	};
};
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
if (mode === 'time') {
	for (const path of process.env.P?.split(',') ?? [
		'/components/date-picker',
		'/components/button',
		'/blocks/sidebar',
	]) {
		const all = Object.fromEntries(variants.map((v) => [v, []]));
		const loads = [];
		for (let r = 0; r <= rounds; r++) {
			for (const v of r % 2 ? variants : [...variants].reverse()) {
				const x = await visit(v, path, rate);
				if (r) all[v].push(x);
			}
			loads.push(os.loadavg()[0].toFixed(1));
		}
		console.log(`\n${path} throttle ${rate} rounds ${rounds} load ${loads.join(' ')}`);
		for (const v of variants) {
			const a = all[v];
			const f = (k) =>
				`${k} ${q(
					a.map((x) => x[k]),
					0.5,
				).toFixed(0)} [${q(
					a.map((x) => x[k]),
					0.25,
				).toFixed(0)}-${q(
					a.map((x) => x[k]),
					0.75,
				).toFixed(0)}]`;
			console.log(
				v.padEnd(13),
				f('js'),
				f('style'),
				f('task'),
				f('long'),
				'transitions',
				a.map((x) => x.transitions).join(','),
				'elements',
				a[0].elements,
				'classList overrides',
				a[0].managed,
				JSON.stringify(a[0].stats ?? ''),
				a[0].errors.length ? 'errors ' + a[0].errors.length : '',
				JSON.stringify(a[0].t),
			);
		}
	}
} else {
	const paths = readdirSync('docs/current/analog/public/components', { withFileTypes: true })
		.filter((d) => d.isDirectory())
		.map((d) => `/components/${d.name}`);
	for (const b of ['sidebar', 'calendar', 'login', 'signup', 'stepper']) paths.push(`/blocks/${b}`);
	let total = 0,
		diff = 0,
		tr = { current: 0, notransition: 0, lean: 0 },
		errs = {};
	const samples = [];
	for (const p of paths) {
		const [a, n, b] = await Promise.all(
			(process.env.C?.split(',') ?? ['current', 'notransition', 'lean']).map((v) => visit(v, p, 1)),
		);
		tr.current += a.transitions;
		tr.notransition += n.transitions;
		tr.lean += b.transitions;
		for (const [v, x] of [
			['current', a],
			['lean', b],
		])
			errs[v] = (errs[v] ?? 0) + x.errors.length;
		if (a.classes.length !== b.classes.length)
			console.log('element count differs', p, a.classes.length, b.classes.length);
		a.classes.forEach((c, i) => {
			total++;
			if (c !== b.classes[i]) {
				diff++;
				if (samples.length < 40) samples.push([p, c, b.classes[i]]);
			}
		});
	}
	console.log({ pages: paths.length, elements: total, different: diff, transitions: tr, pageErrors: errs });
	for (const s of samples) console.log(s.join('\n   '));
}
await browser.close();
for (const s of Object.values(servers)) s.close();
process.exit(0);
