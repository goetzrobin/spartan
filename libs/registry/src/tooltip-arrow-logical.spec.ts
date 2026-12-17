import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);

type Direction = 'ltr' | 'rtl';
type Side = 'left' | 'right' | 'inline-start' | 'inline-end';

interface Rule {
	readonly side: string;
	readonly rtl: boolean;
	readonly translateX: string;
}

function block(style: string, selector: string): string {
	const stylesheet = readFileSync(new URL(`./styles/style-${style}.css`, import.meta.url), 'utf8');
	const body = stylesheet.match(new RegExp(`\\.${selector}\\s*\\{([^}]*)\\}`))?.[1];
	if (body === undefined) throw new Error(`${selector} is missing from ${style}`);
	return body.replace('@apply', '').replace(';', '').trim();
}

async function arrowRules(style: string): Promise<Rule[]> {
	const classes = `${block(style, 'spartan-tooltip-arrow')} ${block(style, 'spartan-tooltip-arrow-logical')}`;
	const compiler = await compile(
		`@import 'tailwindcss/theme';\n@import 'tailwindcss/utilities';\n.arrow { @apply ${classes}; }`,
		{
			base: __dirname,
			loadStylesheet: async (id: string, base: string) => {
				const path = require.resolve(`${id}.css`);
				return { path, base, content: readFileSync(path, 'utf8') };
			},
		},
	);
	const css = compiler.build([]);
	const rules: Rule[] = [];
	for (const match of css.matchAll(/(&:where\(:dir\(rtl\)[^{]*\{\s*)?&\[data-side="([^"]+)"\]\s*\{([^}]*)\}/g)) {
		const side = match[2] ?? '';
		const translateX = (match[3] ?? '').match(/--tw-translate-x:\s*([^;]+);/)?.[1]?.trim();
		if (translateX === undefined) continue;
		rules.push({ side, rtl: match[1] !== undefined, translateX });
	}
	return rules;
}

function offset(rules: readonly Rule[], side: Side, direction: Direction): string | null {
	const applies = rules.filter((rule) => rule.side === side && (!rule.rtl || direction === 'rtl'));
	return applies.at(-1)?.translateX ?? null;
}

function mirrored(value: string | null): string | null {
	if (value === null) return null;
	return value.startsWith('-') ? value.slice(1) : `-${value}`;
}

describe('tooltip arrow nudge on a logical side', () => {
	for (const style of ['luma', 'maia']) {
		it(`moves the arrow on inline-end as on right in LTR, and mirrors it in RTL, for ${style}`, async () => {
			const rules = await arrowRules(style);
			const right = offset(rules, 'right', 'ltr');
			const left = offset(rules, 'left', 'ltr');

			expect(right).toBe('1.5px');
			expect(left).toBe('-1.5px');
			expect(offset(rules, 'inline-end', 'ltr')).toBe(right);
			expect(offset(rules, 'inline-start', 'ltr')).toBe(left);
			expect(offset(rules, 'inline-end', 'rtl')).toBe(mirrored(right));
			expect(offset(rules, 'inline-start', 'rtl')).toBe(mirrored(left));
		});
	}
});
