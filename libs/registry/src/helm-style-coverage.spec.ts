import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { STYLES, type Style } from './styles/style';

// Every `spartan-*` class that a helm component puts on an element is a hook for the design styles in
// `./styles/style-<name>.css`. A class that a style does not define leaves that part unstyled in that
// style, which is how context-menu-next shipped without background, border or padding in five of the
// six styles. This spec fails when a helm class has no rule in a style, unless it is listed below.

interface StyleHook {
	readonly missingIn: readonly Style[];
	readonly reason: string;
}

const ALL_STYLES = STYLES;
const MARKER_ONLY =
	'shadcn puts this marker class on the element and defines no rule for it in any style; the part is styled by the classes next to it in the component';

// Helm classes that a style deliberately has no rule for. Each entry matches shadcn's styles at the
// commit in tools/ratchet/shadcn-classes.json: shadcn's `cn-<part>` has no rule, or an empty one, in the
// styles listed. The spec fails when an entry is no longer used by helm or a listed style defines it.
const STYLE_HOOKS: Readonly<Record<string, StyleHook>> = {
	'spartan-accordion': {
		missingIn: ['nova', 'vega', 'lyra'],
		reason: 'shadcn styles the accordion root only in maia, mira and luma',
	},
	'spartan-accordion-trigger-icon': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-alert-dialog-footer': {
		missingIn: ['vega', 'lyra', 'maia', 'mira', 'luma'],
		reason: 'shadcn styles the alert dialog footer only in nova',
	},
	'spartan-button-group-orientation-horizontal': {
		missingIn: ['lyra'],
		reason: 'shadcn has no rule for the button group orientation in lyra',
	},
	'spartan-button-group-orientation-vertical': {
		missingIn: ['lyra'],
		reason: 'shadcn has no rule for the button group orientation in lyra',
	},
	'spartan-card-action': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-carousel-next': {
		missingIn: ['lyra'],
		reason: 'shadcn has no rule for the carousel buttons in lyra',
	},
	'spartan-carousel-previous': {
		missingIn: ['lyra'],
		reason: 'shadcn has no rule for the carousel buttons in lyra',
	},
	'spartan-code-block-code': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-code-block-copy-button': {
		missingIn: ['nova', 'vega', 'lyra', 'maia', 'mira'],
		reason: 'shadcn has an empty rule for the copy button in every style but luma',
	},
	'spartan-code-block-line-variant-default': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-context-menu-trigger': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-dialog-footer': {
		missingIn: ['lyra'],
		reason: 'shadcn has no rule for the dialog footer in lyra',
	},
	'spartan-drawer-content-base': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-field-orientation-horizontal': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-field-orientation-responsive': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-field-orientation-vertical': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-input-group-button-size-sm': {
		missingIn: ['nova', 'vega', 'maia', 'luma'],
		reason: 'shadcn styles the small input group button only in lyra and mira',
	},
	'spartan-input-otp-caret': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-marker-variant-default': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-native-select-wrapper': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-pagination': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-pagination-link': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-pagination-previous-text': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-progress-root': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-questionnaire-choice-input': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-trace-collapsible': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-trace-description': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
	'spartan-trace-title': { missingIn: ALL_STYLES, reason: MARKER_ONLY },
};

const HELM_ROOT = fileURLToPath(new URL('../../helm', import.meta.url));

// A `spartan-` class as a whole token: not part of `@spartan-ng/...`, a path, a selector, a template
// expression or an attribute name such as `data-matches-spartan-invalid`.
const HELM_CLASS = /(?<![\w@/.$-])spartan-[a-z0-9]+(?:-[a-z0-9]+)*(?![\w$-])/g;
const DYNAMIC_HELM_CLASS = /(?<![\w@/.$-])spartan-[a-z0-9-]*\$\{/g;

function isComponentSource(path: string): boolean {
	return (
		path.endsWith('.ts') &&
		!path.endsWith('.spec.ts') &&
		!path.endsWith('.test.ts') &&
		!path.endsWith('test-setup.ts') &&
		!path.includes('/__tests__/')
	);
}

function componentSources(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : componentSources(path);
		return path.includes('/src/') && isComponentSource(path) ? [path] : [];
	});
}

const SOURCES = componentSources(HELM_ROOT).map((path) => ({
	path: relative(HELM_ROOT, path),
	text: readFileSync(path, 'utf8'),
}));

function helmClasses(): ReadonlyMap<string, readonly string[]> {
	const used = new Map<string, string[]>();
	for (const { path, text } of SOURCES) {
		for (const [name] of text.matchAll(HELM_CLASS)) {
			used.set(name, [...(used.get(name) ?? []), path]);
		}
	}
	return used;
}

// A class is defined by a style when it appears in the selector of a rule with a non-empty body.
function definedClasses(style: Style): ReadonlySet<string> {
	const css = readFileSync(new URL(`./styles/style-${style}.css`, import.meta.url), 'utf8');
	const defined = new Set<string>();
	for (const [, selector, body] of css.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
		if (body.trim() === '') continue;
		for (const [, name] of selector.matchAll(/\.(spartan-[a-z0-9-]+)(?![a-z0-9-])/g)) defined.add(name);
	}
	return defined;
}

const USED = helmClasses();
const DEFINED: Readonly<Record<Style, ReadonlySet<string>>> = Object.fromEntries(
	STYLES.map((style) => [style, definedClasses(style)]),
) as Record<Style, ReadonlySet<string>>;

function isAllowed(name: string, style: Style): boolean {
	return STYLE_HOOKS[name]?.missingIn.includes(style) ?? false;
}

describe('helm style coverage', () => {
	it('finds the helm component sources and their classes', () => {
		expect(SOURCES.length).toBeGreaterThan(100);
		expect(USED.size).toBeGreaterThan(300);
		expect(USED.has('spartan-context-menu-content')).toBe(true);
	});

	it('builds no helm class name from a template expression, which this check could not see', () => {
		const dynamic = SOURCES.flatMap(({ path, text }) =>
			[...text.matchAll(DYNAMIC_HELM_CLASS)].map(([match]) => `${path}: ${match}`),
		);
		expect(dynamic).toEqual([]);
	});

	for (const style of STYLES) {
		it(`defines every helm class in style-${style}.css`, () => {
			const missing = [...USED.keys()]
				.filter((name) => !DEFINED[style].has(name) && !isAllowed(name, style))
				.sort()
				.map((name) => `${name} (${[...new Set(USED.get(name))].join(', ')})`);
			expect(missing).toEqual([]);
		});
	}

	it('lists only classes that helm still uses', () => {
		const unused = Object.keys(STYLE_HOOKS).filter((name) => !USED.has(name));
		expect(unused).toEqual([]);
	});

	it('lists a style for a class only while that style has no rule for it', () => {
		const stale = Object.entries(STYLE_HOOKS).flatMap(([name, hook]) =>
			hook.missingIn.filter((style) => DEFINED[style].has(name)).map((style) => `${name} in ${style}`),
		);
		expect(stale).toEqual([]);
	});

	it('gives every listed class a reason and at least one style', () => {
		const incomplete = Object.entries(STYLE_HOOKS)
			.filter(([, hook]) => hook.missingIn.length === 0 || hook.reason.trim() === '')
			.map(([name]) => name);
		expect(incomplete).toEqual([]);
	});
});
