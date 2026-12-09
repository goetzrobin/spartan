import { logger, readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { migrateResizableSizesGenerator } from './generator';

const FILE = 'apps/app/src/app/app.component.ts';

describe('migrate-resizable-sizes generator', () => {
	let tree: Tree;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^2.0.0' } }));
	});

	it('writes numeric sizes as percentages and warns about the bindings it cannot rewrite', async () => {
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		tree.write(
			FILE,
			[
				`import { Component } from '@angular/core';`,
				`import { HlmResizableImports } from '@spartan-ng/helm/resizable';`,
				`@Component({`,
				`	imports: [HlmResizableImports],`,
				`	template: \``,
				`		<hlm-resizable-group>`,
				`			<hlm-resizable-panel [defaultSize]="30" [minSize]="10" />`,
				`			<hlm-resizable-handle />`,
				`			<hlm-resizable-panel [defaultSize]="rest()" maxSize="80" />`,
				`		</hlm-resizable-group>`,
				`	\`,`,
				`})`,
				`export class App {}`,
			].join('\n'),
		);

		await migrateResizableSizesGenerator(tree, { skipFormat: true });

		const content = tree.read(FILE, 'utf-8');
		expect(content).toContain('<hlm-resizable-panel defaultSize="30%" minSize="10%" />');
		expect(content).toContain('<hlm-resizable-panel [defaultSize]="rest()" maxSize="80" />');
		expect(warn).toHaveBeenCalledTimes(1);
		expect(warn.mock.calls[0][0]).toContain(`${FILE}:9 [defaultSize]="rest()"`);
		warn.mockRestore();
	});

	it('changes nothing on 1.x, where the panel reads only numbers', async () => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^1.11.0' } }));
		const template = `<hlm-resizable-panel [defaultSize]="30" />`;
		tree.write('apps/app/src/app/app.component.html', template);

		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		await migrateResizableSizesGenerator(tree, { skipFormat: true });
		expect(warn).not.toHaveBeenCalled();
		warn.mockRestore();
		expect(tree.read('apps/app/src/app/app.component.html', 'utf-8')).toBe(template);
	});

	it('records the migration, and still runs when asked by hand in a workspace that started on 2.0', async () => {
		const template = 'apps/app/src/app/app.component.html';
		tree.write(template, `<hlm-resizable-panel [defaultSize]="30" />`);
		await migrateResizableSizesGenerator(tree, { skipFormat: true });
		expect(readJson(tree, 'components.json').appliedMigrations).toEqual(['resizable-sizes']);

		writeJson(tree, 'components.json', {
			appliedMigrations: ['accordion-arrow-keys', 'resizable-sizes', 'tabs-activation'],
		});
		tree.write(template, `<hlm-resizable-panel [minSize]="20" />`);
		await migrateResizableSizesGenerator(tree, { skipFormat: true });
		expect(tree.read(template, 'utf-8')).toBe(`<hlm-resizable-panel minSize="20%" />`);
	});
});
