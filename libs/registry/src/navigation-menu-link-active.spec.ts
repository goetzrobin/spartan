// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const PRESET = readFileSync(join(__dirname, '../../brain/hlm-tailwind-preset.css'), 'utf8');
const ACTIVE_VARIANT = PRESET.match(/@custom-variant data-active \{[\s\S]*?\n\}/)?.[0] ?? '';

/** The selector under which a theme paints the background of an active link at rest. */
async function activeSelector(style: string): Promise<string> {
	const stylesheet = readFileSync(join(__dirname, `styles/style-${style}.css`), 'utf8');
	const body = stylesheet.match(/\.spartan-navigation-menu-link\s*\{\s*@apply ([^;]*);/)?.[1];
	if (body === undefined) throw new Error(`spartan-navigation-menu-link is missing from ${style}`);
	const background = body.split(/\s+/).filter((name) => name.endsWith(':bg-muted/50'));
	const compiler = await compile(
		`@import 'tailwindcss/theme';\n@import 'tailwindcss/utilities';\n${ACTIVE_VARIANT}\n@theme { --color-muted: red; }\n.link { @apply ${background.join(' ')}; }`,
		{
			base: __dirname,
			loadStylesheet: async (id: string, base: string) => {
				const path = require.resolve(`${id}.css`);
				return { path, base, content: readFileSync(path, 'utf8') };
			},
		},
	);
	const selector = compiler.build([]).match(/^\.link[^{]*(?=\{)/m)?.[0];
	if (selector === undefined) throw new Error(`the active background is missing from ${style}`);
	return selector.trim();
}

function link(active: string | null): HTMLElement {
	const element = document.createElement('a');
	element.className = 'link';
	if (active !== null) element.setAttribute('data-active', active);
	return element;
}

describe.each(['luma', 'lyra', 'maia', 'mira', 'nova', 'vega'])('active navigation menu link in %s', (style) => {
	it.each([
		['the 1.x data-active="true"', 'true', true],
		['the 2.0 data-active=""', '', true],
		['no data-active', null, false],
	])('with %s', async (_, active, painted) => {
		expect(link(active).matches(await activeSelector(style))).toBe(painted);
	});
});
