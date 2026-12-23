// node docs-bench.mjs time [rounds] [throttle] | compare
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import http from 'node:http';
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
				const k =
					location.pathname +
					' ' +
					e.target.tagName +
					' ' +
					(e.target.getAttribute('data-slot') ?? '') +
					' ' +
					e.propertyName +
					' ' +
					(e.target.getAttribute('class') ?? '').slice(0, 90);
				__t[k] = (__t[k] ?? 0) + 1;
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

const paths = readdirSync('docs/current/analog/public/components', { withFileTypes: true })
	.filter((d) => d.isDirectory())
	.map((d) => '/components/' + d.name);
for (const p of paths) {
	const r = {};
	for (const v of ['current', 'lean']) r[v] = await visit(v, p, 1);
	if (r.current.transitions !== r.lean.transitions)
		console.log(
			p,
			r.current.transitions,
			r.lean.transitions,
			'\n  current',
			JSON.stringify(r.current.t),
			'\n  lean',
			JSON.stringify(r.lean.t),
		);
}
await browser.close();
process.exit(0);
