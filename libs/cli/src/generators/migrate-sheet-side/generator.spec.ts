import { logger, readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { migrateSheetSideGenerator } from './generator';

const COMPONENT = 'apps/app/src/app/app.component.ts';
const TEMPLATE = 'apps/app/src/app/settings.component.html';

describe('migrate-sheet-side generator', () => {
	let tree: Tree;
	let info: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^2.0.0' } }));
		info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);
	});

	afterEach(() => info.mockRestore());

	it('moves the side of a helm sheet to its content in an inline template', async () => {
		tree.write(
			COMPONENT,
			[
				`import { Component } from '@angular/core';`,
				`import { HlmSheetImports } from '@spartan-ng/helm/sheet';`,
				`@Component({`,
				`	imports: [HlmSheetImports],`,
				`	template: \``,
				`		<hlm-sheet side="right">`,
				`			<button hlmSheetTrigger>Open</button>`,
				`			<hlm-sheet-content *hlmSheetPortal="let ctx">Content</hlm-sheet-content>`,
				`		</hlm-sheet>`,
				`	\`,`,
				`})`,
				`export class App {}`,
			].join('\n'),
		);

		await migrateSheetSideGenerator(tree, { skipFormat: true });

		const written = tree.read(COMPONENT, 'utf-8');
		expect(written).toContain(`		<hlm-sheet>\n`);
		expect(written).toContain('<hlm-sheet-content side="right" *hlmSheetPortal="let ctx">Content</hlm-sheet-content>');
		expect(info).toHaveBeenCalledTimes(1);
		expect(info.mock.calls[0][0]).toContain(COMPONENT);
	});

	it('moves a bound side and writes the 1.x default in an external template', async () => {
		tree.write(
			TEMPLATE,
			[
				`<hlm-sheet [side]="side()">`,
				`	<hlm-sheet-content *hlmSheetPortal></hlm-sheet-content>`,
				`</hlm-sheet>`,
				`<brn-sheet>`,
				`	<div brnSheetContent *brnSheetPortal></div>`,
				`</brn-sheet>`,
			].join('\n'),
		);

		await migrateSheetSideGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(
			[
				`<hlm-sheet>`,
				`	<hlm-sheet-content [side]="side()" *hlmSheetPortal></hlm-sheet-content>`,
				`</hlm-sheet>`,
				`<brn-sheet>`,
				`	<div brnSheetContent side="top" *brnSheetPortal></div>`,
				`</brn-sheet>`,
			].join('\n'),
		);
	});

	it('leaves sheets whose content names the side, and a side on a trigger, and reports nothing', async () => {
		const template = [
			`<hlm-sheet><hlm-sheet-content side="left" *hlmSheetPortal></hlm-sheet-content></hlm-sheet>`,
			`<hlm-sheet>`,
			`	<button hlmSheetTrigger side="left">Open</button>`,
			`	<hlm-sheet-content [side]="side()" *hlmSheetPortal></hlm-sheet-content>`,
			`</hlm-sheet>`,
		].join('\n');
		tree.write(TEMPLATE, template);

		await migrateSheetSideGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(template);
		expect(info).not.toHaveBeenCalled();
	});

	it('writes it once: a second run changes nothing', async () => {
		tree.write(TEMPLATE, `<hlm-sheet side="left"><hlm-sheet-content /></hlm-sheet>`);

		await migrateSheetSideGenerator(tree, { skipFormat: true });
		const once = tree.read(TEMPLATE, 'utf-8');
		await migrateSheetSideGenerator(tree, { skipFormat: true });

		expect(once).toBe(`<hlm-sheet><hlm-sheet-content side="left" /></hlm-sheet>`);
		expect(tree.read(TEMPLATE, 'utf-8')).toBe(once);
	});

	it('changes nothing on 1.x, where the sheet reads its side on the root', async () => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^1.11.0' } }));
		const template = `<hlm-sheet side="left"><hlm-sheet-content /></hlm-sheet>`;
		tree.write(TEMPLATE, template);

		await migrateSheetSideGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(template);
	});

	it('on 1.x, migrates a component that already imports sheet-next', async () => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^1.11.0' } }));
		tree.write(
			COMPONENT,
			`import { HlmSheetImports } from '@spartan-ng/helm/sheet-next';\n@Component({ template: '<hlm-sheet side="left"><hlm-sheet-content /></hlm-sheet>' })\nexport class App {}\n`,
		);

		await migrateSheetSideGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toContain('<hlm-sheet><hlm-sheet-content side="left" /></hlm-sheet>');
	});
	it('records the migration, and still runs when asked by hand in a workspace that started on 2.0', async () => {
		tree.write(TEMPLATE, `<hlm-sheet side="left"><hlm-sheet-content /></hlm-sheet>`);
		await migrateSheetSideGenerator(tree, { skipFormat: true });
		expect(readJson(tree, 'components.json').appliedMigrations).toEqual(['sheet-side']);

		writeJson(tree, 'components.json', { appliedMigrations: ['resizable-sizes', 'sheet-side', 'tabs-activation'] });
		const fresh = 'apps/app/src/app/fresh.component.html';
		tree.write(fresh, `<div brnSheet><div brnSheetContent></div></div>`);
		await migrateSheetSideGenerator(tree, { skipFormat: true });
		expect(tree.read(fresh, 'utf-8')).toBe(`<div brnSheet><div brnSheetContent side="top"></div></div>`);
	});

	it('run by hand, records the migration also when something is left for a person', async () => {
		tree.write(TEMPLATE, `<hlm-sheet side="left"><ng-content /></hlm-sheet>`);
		await migrateSheetSideGenerator(tree, { skipFormat: true });
		expect(readJson(tree, 'components.json').appliedMigrations).toEqual(['sheet-side']);
	});
});
