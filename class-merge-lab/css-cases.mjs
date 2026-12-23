// CSS-only design: helm class with a prefix variant, consumer class plain. Compared with what cn() leaves on the element.
import { cn } from 'cn';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
await p.setContent(`<style>${readFileSync('dist/layers.css', 'utf8')}</style><div id=h></div>`);
const cases = [
	['same utility', 'p-4', 'p-2'],
	['px-2 over p-4', 'p-4', 'px-2'],
	['pl-4 over px-2', 'px-2', 'pl-4'],
	['px-2 over pl-4', 'pl-4', 'px-2'],
	['p-2 over px-4', 'px-4', 'p-2'],
	['display', 'inline-flex', 'block'],
	['hidden', 'flex', 'hidden'],
	['w-4 over size-9', 'size-9', 'w-4'],
	['text-lg over leading-none', 'text-sm leading-none', 'text-lg'],
	['arbitrary helm', 'p-[13px]', 'p-2'],
	['arbitrary consumer', 'p-4', 'p-[13px]'],
	['helm hover:bg, consumer bg, hovered', 'hover:bg-green-500', 'bg-red-500', 'hover'],
	['helm md:p-6, consumer p-2', 'p-4 md:p-6', 'p-2'],
	['helm data-open:p-6, consumer p-2', 'p-4 data-open:p-6', 'p-2', 'open'],
	['helm has-[b]:p-6, consumer p-2', 'has-[b]:p-6', 'p-2'],
	['helm p-4!, consumer p-2!', 'p-4!', 'p-2!'],
	['helm p-4!, consumer p-2', 'p-4!', 'p-2'],
	['two helm directives p-4 then p-2', 'p-4', '', '', 'p-2'],
	['consumer class p-4 and [class.p-2]', '', 'p-4 p-2'],
];
const read = async (cls, state) => {
	await p.evaluate(
		([c, s]) => {
			h.className = c;
			h.innerHTML = '<b></b>';
			s === 'open' ? h.setAttribute('data-open', '') : h.removeAttribute('data-open');
			h.style.cssText = 'min-height:20px';
		},
		[cls, state],
	);
	if (state === 'hover') await p.hover('#h', { position: { x: 5, y: 5 } });
	else await p.mouse.move(900, 590);
	return p.evaluate(() => {
		const s = getComputedStyle(h);
		return ['display', 'paddingTop', 'paddingLeft', 'paddingRight', 'width', 'lineHeight', 'backgroundColor']
			.map((k) => (k === 'width' && s.display !== 'none' && parseFloat(s.width) > 100 ? 'wide' : s[k]))
			.join(' ');
	});
};
const pre = (v, c) =>
	c
		.split(' ')
		.filter(Boolean)
		.map((x) => v + x)
		.join(' ');
for (const [n, helm, consumer, state, second] of cases) {
	const want = await read(cn(helm, second, consumer), state);
	const r = {};
	for (const [k, v] of [
		['none', ''],
		['layer', 'hl:'],
		['where', 'hw:'],
	])
		r[k] = (await read([pre(v, helm), pre(v, second ?? ''), consumer].join(' '), state)) === want ? 'ok' : 'DIFF';
	console.log(n.padEnd(42), JSON.stringify(r), '  merge:', cn(helm, second, consumer));
}
await b.close();
