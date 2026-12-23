const [v, kind, warm = 15, rounds = 15] = process.argv.slice(2);
const { render } = await import(`./dist/${v}-ssr/main.mjs`);
const ids = Array.from({ length: kind === 'statics' ? 2500 : 10000 }, (_, i) => i);
const initial = { statics: [], dynamics: [], [kind]: ids };
const doc = '<html><head></head><body><app-root></app-root></body></html>';
const t = [];
for (let i = 0; i < +warm + +rounds; i++) {
	const s = performance.now();
	await render(doc, initial);
	t.push(performance.now() - s);
}
const m = t.slice(+warm).sort((a, b) => a - b);
console.log(
	JSON.stringify({
		v,
		kind,
		first: +t[0].toFixed(1),
		median: +m[m.length >> 1].toFixed(1),
		min: +m[0].toFixed(1),
		max: +m.at(-1).toFixed(1),
	}),
);
