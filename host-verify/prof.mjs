import { readFileSync, readdirSync } from 'node:fs';
const p = JSON.parse(readFileSync('prof/' + readdirSync('prof')[0]));
const by = new Map(p.nodes.map((n) => [n.id, n]));
const par = new Map();
for (const n of p.nodes) for (const c of n.children ?? []) par.set(c, n.id);
const self = new Map();
p.samples.forEach((s, i) => self.set(s, (self.get(s) ?? 0) + p.timeDeltas[i]));
const total = [...self.values()].reduce((a, b) => a + b, 0);
const S = {},
	T = {};
for (const [id, t] of self) {
	const k = (n) => `${n.callFrame.functionName || '(anon)'}:${n.callFrame.lineNumber + 1}`;
	S[k(by.get(id))] = (S[k(by.get(id))] ?? 0) + t;
	const seen = new Set();
	for (let i = id; i; i = par.get(i)) {
		const x = k(by.get(i));
		if (!seen.has(x)) {
			seen.add(x);
			T[x] = (T[x] ?? 0) + t;
		}
	}
}
const top = (o, n) =>
	Object.entries(o)
		.sort((a, b) => b[1] - a[1])
		.slice(0, n)
		.map(([k, v]) => `${k} ${((100 * v) / total).toFixed(1)}%`)
		.join('\n  ');
console.log('self\n ', top(S, 22));
console.log(
	'inclusive (class code)\n ',
	Object.entries(T)
		.filter(([k]) =>
			/brnClasses|trackClassList|updateElement|updateClasses|adoptOutside|cleanupManager|toClassList|mergeCached|DOMTokenList|onDestroy|EffectRef|runEffects|defineProperty|serialize|className|classList|executeOnDestroys|destroyLView|get style|scheduleUpdate|HostAttributeToken|creationEffect|effect:/.test(
				k,
			),
		)
		.sort((a, b) => b[1] - a[1])
		.slice(0, 34)
		.map(([k, v]) => `${k} ${((100 * v) / total).toFixed(1)}%`)
		.join('\n  '),
);
