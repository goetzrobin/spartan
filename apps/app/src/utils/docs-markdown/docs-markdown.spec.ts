import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { docsPages, docsRoute, llmsIndex, pageMarkdown } from './docs-markdown';
import { templateMarkdown } from './template-markdown';

const page = `
import { Component, computed, inject } from '@angular/core';
import { defaultImports } from './widget.preview';

export const routeMeta = { meta: metaWith('spartan/ui - Widget', 'Shows a widget.') };

@Component({
	selector: 'spartan-widget',
	template: \`
		<section spartanMainSection>
			<spartan-section-intro name="Widget" lead="Shows a widget." />
			<spartan-install-tabs primitive="widget" />
			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<spartan-code [code]="_defaultImports" />
			<h3 id="basic" spartanH4>Basic</h3>
			<p>Use <code>hlmWidget</code> on any element. See <a href="/components/button">Button</a>.</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab><spartan-widget-basic /></div>
				<spartan-code secondTab [code]="_basicCode()" />
			</spartan-tabs>
			<spartan-cli-tabs nxCode="npx nx g @spartan-ng/cli:init" ngCode="ng g @spartan-ng/cli:init" />
			<spartan-section-sub-heading id="hlm-api">Helm API</spartan-section-sub-heading>
			<spartan-ui-api-docs docType="helm" />
			<spartan-page-bottom-nav><spartan-page-bottom-nav-link href="x" label="X" /></spartan-page-bottom-nav>
		</section>
	\`,
})
export default class WidgetPage {
	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('widget');
	protected readonly _basicCode = computed(() => this._snippets()['basic']);
	protected readonly _defaultImports = defaultImports;
}
`;

function fixture(): { pagesDir: string; dataDir: string; file: string } {
	const root = mkdtempSync(path.join(tmpdir(), 'docs-md-'));
	const pagesDir = path.join(root, 'pages');
	const folder = path.join(pagesDir, '(components)', 'components', '(widget)');
	const dataDir = path.join(root, 'data');
	mkdirSync(folder, { recursive: true });
	mkdirSync(path.join(dataDir, 'primitives-snippets'), { recursive: true });
	mkdirSync(path.join(dataDir, 'ui-api'), { recursive: true });
	const file = path.join(folder, 'widget.page.ts');
	writeFileSync(file, page);
	writeFileSync(
		path.join(folder, 'widget.preview.ts'),
		"export const defaultImports = `import { HlmWidget } from '@spartan-ng/helm/widget';`;",
	);
	writeFileSync(
		path.join(dataDir, 'primitives-snippets', 'widget.json'),
		JSON.stringify({
			widget: { basic: "@Component({ selector: 'spartan-widget-basic' })\nexport class WidgetBasic {}" },
		}),
	);
	writeFileSync(
		path.join(dataDir, 'ui-api', 'widget.json'),
		JSON.stringify({
			widget: {
				helm: {
					HlmWidget: {
						selector: '[hlmWidget]',
						inputs: [{ name: 'size', type: "'sm' | 'lg'", defaultValue: "'sm'", description: 'How big.' }],
					},
				},
			},
		}),
	);
	return { pagesDir, dataDir, file };
}

describe('docs markdown', () => {
	it('turns a docs page into markdown with example source, install commands and API tables', () => {
		const { dataDir, file } = fixture();
		const markdown = pageMarkdown(file, dataDir) ?? '';
		expect(markdown).toContain('# Widget\n\nShows a widget.');
		expect(markdown).toContain('```sh\nnpx nx g @spartan-ng/cli:ui widget\n```');
		expect(markdown).toContain("## Usage\n\n```ts\nimport { HlmWidget } from '@spartan-ng/helm/widget';\n```");
		expect(markdown).toContain('Use `hlmWidget` on any element. See [Button](/components/button).');
		expect(markdown).toContain('### Basic\n\nUse `hlmWidget`');
		expect(markdown).toContain(
			"```ts\n@Component({ selector: 'spartan-widget-basic' })\nexport class WidgetBasic {}\n```",
		);
		expect(markdown).toContain('```sh\nng g @spartan-ng/cli:init\n```');
		expect(markdown).toContain("| size | `'sm' \\| 'lg'` | 'sm' | How big. |");
		expect(markdown).not.toContain('spartan-widget-basic />');
		expect(markdown).not.toContain('X');
	});

	it('maps page files to their routes and lists them in llms.txt', () => {
		const { pagesDir, file } = fixture();
		expect(docsRoute(pagesDir, file)).toBe('/components/widget');
		const pages = docsPages(pagesDir);
		expect(pages).toEqual([{ route: '/components/widget', file }]);
		expect(llmsIndex(pages, 'https://www.spartan.ng')).toContain(
			'- [widget](https://www.spartan.ng/components/widget.md): Shows a widget.',
		);
	});

	it('reads the first case of a @switch block', () => {
		const data = { code: new Map(), snippets: {}, api: null, primitive: null };
		const markdown = templateMarkdown(
			`@switch (mode) { @case ('a') { <p>First case</p> } @case ('b') { <p>Second case</p> } }`,
			data,
		);
		expect(markdown).toBe('First case\n');
	});

	it('converts every docs page of the site', () => {
		const pagesDir = path.resolve(__dirname, '../../app/pages');
		const dataDir = path.resolve(__dirname, '../../public/data');
		const pages = docsPages(pagesDir);
		expect(pages.length).toBeGreaterThan(80);
		for (const docsPage of pages) {
			expect(pageMarkdown(docsPage.file, dataDir)?.startsWith('# '), docsPage.route).toBe(true);
		}
	});
});
