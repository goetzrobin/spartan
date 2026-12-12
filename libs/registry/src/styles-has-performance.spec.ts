import tailwind from '@tailwindcss/postcss';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';
import { describe, expect, it } from 'vitest';
import { STYLES } from './styles/style';

// A `:has()` on an ancestor of the styled element, as in `.group:has(> [data-variant=outline]) > input` or
// `:root:has(x) *`, makes Chrome restyle the whole document on DOM inserts. The button group rules that shadcn
// ships in this form cost about 85 ms per inserted element on the button group docs page (27 groups), which made
// overlay animations stutter. A `:has()` on the styled element itself, as in `input:has(~ [data-variant=outline])`,
// or one followed only by a sibling combinator, measured as cheap.
//
// This spec compiles every style with Tailwind and fails on a `:has()` that is followed by a child (`>`) or
// descendant combinator, unless the rule is listed below. Rewrite a new rule so the `:has()` sits on the styled
// element (sibling combinators and `:nth-last-child(1 of S)` help) instead of adding it here.

// Rules in this form that shadcn ships and nobody has rewritten yet, keyed by the spartan class that owns the rule
// and the `:has()` argument. The spec fails when an entry is no longer in any style, so this list only gets shorter.
const KNOWN_ANCESTOR_HAS: readonly string[] = [
	'spartan-alert-dialog-title :has([data-slot="alert-dialog-media"])',
	'spartan-alert-title :has(> ng-icon)',
	'spartan-avatar-group-count :has([data-size="lg"])',
	'spartan-avatar-group-count :has([data-size="sm"])',
	'spartan-checkbox :has(:disabled)',
	'spartan-code-block-content :has([data-slot="code-block-footer"])',
	'spartan-code-block-content :has([data-slot="code-block-header"])',
	'spartan-input-group :has(> [data-align="block-end"])',
	'spartan-input-group :has(> [data-align="block-start"])',
	'spartan-input-group :has(> [data-align="inline-end"])',
	'spartan-input-group :has(> [data-align="inline-start"])',
	'spartan-input-group-addon-align-block-end :has(> input)',
	'spartan-input-group-addon-align-block-start :has(> input)',
	'spartan-item-media :has([data-slot="item-description"])',
	'spartan-questionnaire-choice-indicator :has([data-slot="questionnaire-choice-description"])',
	'spartan-questionnaire-shortcut :has([data-slot="questionnaire-choice-description"])',
	'spartan-sidebar-menu-button :has([data-sidebar="menu-action"])',
];

const WORKSPACE_ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '../../..');

async function compileStyle(style: string): Promise<string> {
	const input = [
		`@import 'tailwindcss' source(none);`,
		`@import './libs/brain/hlm-tailwind-preset.css';`,
		`@import './libs/registry/src/styles/style-${style}.css';`,
	].join('\n');
	const result = await postcss([tailwind({ base: WORKSPACE_ROOT, optimize: { minify: false } })]).process(input, {
		from: join(WORKSPACE_ROOT, 'styles-has-performance.css'),
	});
	return result.css;
}

/** The `:has()` pseudos of a selector that a child or descendant combinator follows, at their own level or above. */
function ancestorHas(selector: string): string[] {
	const found: string[] = [];
	selectorParser((root) => {
		root.walkPseudos((pseudo) => {
			if (pseudo.value !== ':has') return;
			let node: selectorParser.Node = pseudo;
			for (;;) {
				const parent: selectorParser.Container | undefined = node.parent;
				if (!parent) return;
				const after = parent.nodes.slice(parent.nodes.indexOf(node) + 1);
				if (after.some((n) => n.type === 'combinator' && (n.value.trim() === '>' || n.value.trim() === ''))) {
					found.push(String(pseudo).replace(/\s+/g, ' ').replace('( ', '(').trim());
					return;
				}
				const container: selectorParser.Container | undefined = parent.parent;
				if (selectorParser.isSelector(container)) node = container;
				else if (selectorParser.isPseudo(container) && container.value !== ':has') node = container;
				else return;
			}
		});
	}).processSync(selector);
	return found;
}

function ownerClass(selector: string): string {
	const classes = selector.match(/spartan-[\w-]+/g);
	return classes ? classes[classes.length - 1] : '(no spartan class)';
}

async function ancestorHasKeys(style: string): Promise<Set<string>> {
	const keys = new Set<string>();
	postcss.parse(await compileStyle(style)).walkRules((rule) => {
		for (const selector of rule.selectors) {
			if (!selector.includes(':has(')) continue;
			for (const has of ancestorHas(selector)) keys.add(`${ownerClass(selector)} ${has}`);
		}
	});
	return keys;
}

describe('style :has() performance', () => {
	it('finds the slow form in a selector', () => {
		expect(ancestorHas('.g:has(> [data-variant=outline]) > input')).toEqual([':has(> [data-variant=outline])']);
		expect(ancestorHas(':is(.g:has(> [data-variant=outline]) > *)[data-slot=x]')).toHaveLength(1);
		expect(ancestorHas(':root:has(x) *')).toHaveLength(1);
		expect(ancestorHas('.g > input:has(~ [data-variant=outline])')).toEqual([]);
		expect(ancestorHas('.g > [data-slot]:not(:has(~ [data-slot]))')).toEqual([]);
		expect(ancestorHas('.g > :has(select:last-child) ~ [data-slot=select-trigger]')).toEqual([]);
		expect(ancestorHas('.g:has(> [data-slot=button-group])')).toEqual([]);
	});

	it('adds no ancestor :has() beyond the known list, and the list has no stale entries', async () => {
		const seen = new Set<string>();
		const unexpected: string[] = [];
		for (const style of STYLES) {
			for (const key of await ancestorHasKeys(style)) {
				seen.add(key);
				if (!KNOWN_ANCESTOR_HAS.includes(key)) unexpected.push(`${style}: ${key}`);
			}
		}
		expect(unexpected).toEqual([]);
		expect(KNOWN_ANCESTOR_HAS.filter((key) => !seen.has(key))).toEqual([]);
	}, 60_000);
});
