import { readFileSync } from 'node:fs';
let s = readFileSync('docs-bench.mjs', 'utf8')
	.split("if (mode === 'time')")[0]
	.replace(
		'__t[e.propertyName] = (__t[e.propertyName] ?? 0) + 1;',
		"const k = location.pathname + ' ' + e.target.tagName + ' ' + (e.target.getAttribute('data-slot') ?? '') + ' ' + e.propertyName + ' ' + (e.target.getAttribute('class') ?? '').slice(0, 90); __t[k] = (__t[k] ?? 0) + 1;",
	);
s += `
const paths = readdirSync('docs/current/analog/public/components', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => '/components/' + d.name);
for (const p of paths) { const r = {}; for (const v of ['current','lean']) r[v] = (await visit(v, p, 1)); if (r.current.transitions !== r.lean.transitions) console.log(p, r.current.transitions, r.lean.transitions, '\\n  current', JSON.stringify(r.current.t), '\\n  lean', JSON.stringify(r.lean.t)); }
await browser.close(); process.exit(0);`;
const { writeFileSync } = await import('node:fs');
writeFileSync('.trans-run.mjs', s);
await import('./.trans-run.mjs');
