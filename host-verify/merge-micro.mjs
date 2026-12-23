import { cn } from 'cn';
import { createCn } from 'cn/config';
let twm;
try {
	twm = (await import('tailwind-merge')).twMerge;
} catch {}
const CARD = 'bg-card text-card-foreground flex flex-col gap-6 rounded-xl border py-6 shadow-sm';
const BTN =
	'inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-4 py-2';
const src = [CARD, BTN, 'leading-none font-semibold', 'px-6', CARD];
const base = ['p-2', 'w-full', 'text-lg', '', 'p-3'];
const N = 2e6;
const own = new Map();
const forms = {
	'cn([s, b])': (s, b) => cn([s, b]),
	'cn(s, b)': (s, b) => cn(s, b),
	'cn(`s b`)': (s, b) => cn(s + ' ' + b),
	'own cache': (s, b) => {
		let m = own.get(s);
		if (!m) own.set(s, (m = new Map()));
		let v = m.get(b);
		if (v === undefined) m.set(b, (v = cn(s, b)));
		return v;
	},
};
for (const order of ['cyclic', 'random']) {
	const idx = Array.from({ length: 4096 }, (_, i) => (order === 'cyclic' ? i % 5 : (Math.random() * 5) | 0));
	for (const [n, f] of Object.entries(forms)) {
		const t = [];
		for (let r = 0; r < 7; r++) {
			const s = process.hrtime.bigint();
			let x = 0;
			for (let i = 0; i < N; i++) {
				const k = idx[i & 4095];
				x += f(src[k], base[k]).length;
			}
			t.push(Number(process.hrtime.bigint() - s) / N);
		}
		t.sort((a, b) => a - b);
		console.log(order, n.padEnd(12), t[3].toFixed(0), 'ns');
	}
}
const mine = createCn({ extend: { classGroups: { 'font-size': [{ text: ['hero'] }] } } });
let bad = 0,
	n = 0;
const all = [...src, 'text-hero', 'p-4!', 'md:p-6', ''];
for (const f of [cn, mine, twm].filter(Boolean))
	for (const s of all)
		for (const b of [...base, 'p-2!', 'text-sm', 'md:p-2', 'hover:bg-red-500', 'gap-2 flex-row']) {
			n++;
			const a = f([s, b]);
			if (a !== f(s, b) || a !== f(s, ...b.split(' '))) bad++;
		}
console.log('same result for array, pair and spread:', n - bad, 'of', n, 'tailwind-merge', !!twm);
