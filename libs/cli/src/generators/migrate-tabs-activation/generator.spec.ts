import { logger, readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { migrateTabsActivationGenerator } from './generator';

const COMPONENT = 'apps/app/src/app/app.component.ts';
const TEMPLATE = 'apps/app/src/app/settings.component.html';

describe('migrate-tabs-activation generator', () => {
	let tree: Tree;
	let info: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^2.0.0' } }));
		info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);
	});

	afterEach(() => info.mockRestore());

	const inline = (template: string[]) =>
		[
			`import { Component } from '@angular/core';`,
			`import { BrnTabsImports } from '@spartan-ng/brain/tabs';`,
			`import { HlmTabsImports } from '@spartan-ng/helm/tabs';`,
			`@Component({`,
			`	imports: [BrnTabsImports, HlmTabsImports],`,
			`	template: \``,
			...template.map((line) => `		${line}`),
			`	\`,`,
			`})`,
			`export class App {}`,
		].join('\n');

	it('writes activateOnFocus on the list of helm tabs in an inline template', async () => {
		tree.write(
			COMPONENT,
			inline([
				`<hlm-tabs tab="account" class="w-full">`,
				`	<hlm-tabs-list><button hlmTabsTrigger="account">Account</button></hlm-tabs-list>`,
				`	<div hlmTabsContent="account">Account</div>`,
				`</hlm-tabs>`,
			]),
		);

		await migrateTabsActivationGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toContain('<hlm-tabs-list activateOnFocus><button hlmTabsTrigger="account">');
		expect(info).toHaveBeenCalledTimes(1);
		expect(info.mock.calls[0][0]).toContain(COMPONENT);
	});

	it('writes activateOnFocus on the list of brain tabs in an inline template', async () => {
		tree.write(
			COMPONENT,
			inline([
				`<div [(brnTabs)]="tab" (tabActivated)="log($event)">`,
				`	<div brnTabsList><button brnTabsTrigger="account">Account</button></div>`,
				`</div>`,
			]),
		);

		await migrateTabsActivationGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toContain(
			'<div brnTabsList activateOnFocus><button brnTabsTrigger="account">',
		);
	});

	it('moves the mode of helm and brain tabs in an external template, and changes nothing in a second run', async () => {
		tree.write(
			TEMPLATE,
			[
				`<hlm-tabs tab="account" activationMode="automatic"><hlm-paginated-tabs-list /></hlm-tabs>`,
				`<section hlmTabs tab="billing" activationMode="manual"><div hlmTabsList></div></section>`,
				`<div brnTabs="security"><div brnTabsList></div></div>`,
			].join('\n'),
		);
		const migrated = [
			`<hlm-tabs tab="account"><hlm-paginated-tabs-list activateOnFocus /></hlm-tabs>`,
			`<section hlmTabs tab="billing"><div hlmTabsList [activateOnFocus]="false"></div></section>`,
			`<div brnTabs="security"><div brnTabsList activateOnFocus></div></div>`,
		].join('\n');

		await migrateTabsActivationGenerator(tree, { skipFormat: true });
		expect(tree.read(TEMPLATE, 'utf-8')).toBe(migrated);
		await migrateTabsActivationGenerator(tree, { skipFormat: true });
		expect(tree.read(TEMPLATE, 'utf-8')).toBe(migrated);
		expect(info).toHaveBeenCalledTimes(1);
	});

	it('warns about a bound mode, which it cannot move, and does not log the file as written', async () => {
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		const template = `<div brnTabs="a" [activationMode]="mode()"><div brnTabsList></div></div>`;
		tree.write(TEMPLATE, template);
		await migrateTabsActivationGenerator(tree, { skipFormat: true });
		expect(tree.read(TEMPLATE, 'utf-8')).toBe(template);
		expect(info).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledTimes(1);
		expect(warn.mock.calls[0][0]).toContain(`${TEMPLATE}:1 <div brnTabs="a"`);
		warn.mockRestore();
	});

	it('changes nothing on 1.x, where the tabs select on focus by default', async () => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^1.11.0' } }));
		const template = `<hlm-tabs tab="account"><hlm-tabs-list></hlm-tabs-list></hlm-tabs>`;
		tree.write(TEMPLATE, template);

		await migrateTabsActivationGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(template);
	});

	it('on 1.x, migrates a component that already imports tabs-next', async () => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^1.11.0' } }));
		tree.write(
			COMPONENT,
			`import { HlmTabsImports } from '@spartan-ng/helm/tabs-next';\n@Component({ template: '<hlm-tabs><hlm-tabs-list></hlm-tabs-list></hlm-tabs>' })\nexport class App {}\n`,
		);

		await migrateTabsActivationGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toContain('<hlm-tabs-list activateOnFocus>');
	});

	it('records the migration, and still runs when asked by hand in a workspace that started on 2.0', async () => {
		tree.write(TEMPLATE, `<hlm-tabs tab="account"><hlm-tabs-list></hlm-tabs-list></hlm-tabs>`);
		await migrateTabsActivationGenerator(tree, { skipFormat: true });
		expect(readJson(tree, 'components.json').appliedMigrations).toEqual(['tabs-activation']);

		writeJson(tree, 'components.json', { startedOn: '2' });
		const fresh = 'apps/app/src/app/fresh.component.html';
		tree.write(fresh, `<div brnTabs="a"><div brnTabsList></div></div>`);
		await migrateTabsActivationGenerator(tree, { skipFormat: true });
		expect(tree.read(fresh, 'utf-8')).toBe(`<div brnTabs="a"><div brnTabsList activateOnFocus></div></div>`);
	});

	it('writes on a wrapper of the list that exposes the input, and warns about one that hides it', async () => {
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		tree.write(
			'apps/app/src/app/wrappers.ts',
			[
				`import { BrnTabsList } from '@spartan-ng/brain/tabs';`,
				`@Directive({ selector: 'open-list', hostDirectives: [{ directive: BrnTabsList, inputs: ['activateOnFocus'] }] })`,
				`export class OpenList {}`,
				`@Directive({ selector: 'closed-list', hostDirectives: [BrnTabsList] })`,
				`export class ClosedList {}`,
			].join('\n'),
		);
		tree.write(TEMPLATE, `<hlm-tabs><open-list /></hlm-tabs><hlm-tabs><closed-list /></hlm-tabs>`);

		await migrateTabsActivationGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(
			`<hlm-tabs><open-list activateOnFocus /></hlm-tabs><hlm-tabs><closed-list /></hlm-tabs>`,
		);
		expect(warn).toHaveBeenCalledTimes(1);
		expect(warn.mock.calls[0][0]).toContain('apps/app/src/app/wrappers.ts:4 ClosedList hosts BrnTabsList');
		expect(tree.exists('components.json')).toBe(false);
		warn.mockRestore();
	});
});
