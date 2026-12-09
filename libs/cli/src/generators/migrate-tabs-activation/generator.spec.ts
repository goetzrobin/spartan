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

	it('writes the activation mode on helm tabs in an inline template', async () => {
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

		expect(tree.read(COMPONENT, 'utf-8')).toContain(
			'<hlm-tabs activationMode="automatic" tab="account" class="w-full">',
		);
		expect(info).toHaveBeenCalledTimes(1);
		expect(info.mock.calls[0][0]).toContain(COMPONENT);
	});

	it('writes the activation mode on brain tabs in an inline template', async () => {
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
			'<div [(brnTabs)]="tab" activationMode="automatic" (tabActivated)="log($event)">',
		);
	});

	it('writes the activation mode on helm and brain tabs in an external template', async () => {
		tree.write(
			TEMPLATE,
			[
				`<hlm-tabs tab="account">`,
				`	<hlm-paginated-tabs-list></hlm-paginated-tabs-list>`,
				`</hlm-tabs>`,
				`<section hlmTabs tab="billing"></section>`,
				`<div brnTabs="security"></div>`,
			].join('\n'),
		);

		await migrateTabsActivationGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(
			[
				`<hlm-tabs activationMode="automatic" tab="account">`,
				`	<hlm-paginated-tabs-list></hlm-paginated-tabs-list>`,
				`</hlm-tabs>`,
				`<section hlmTabs activationMode="automatic" tab="billing"></section>`,
				`<div brnTabs="security" activationMode="automatic"></div>`,
			].join('\n'),
		);
	});

	it('leaves tabs that already set the activation mode, automatic or manual, and reports nothing', async () => {
		const template = [
			`<hlm-tabs tab="account" activationMode="automatic"></hlm-tabs>`,
			`<hlm-tabs tab="billing" activationMode="manual"></hlm-tabs>`,
			`<div brnTabs="security" [activationMode]="mode()"></div>`,
			`<div brnTabs="team" activationMode="manual"></div>`,
			`<hlm-tabs tab="keys"><hlm-tabs-list [activateOnFocus]="false"></hlm-tabs-list></hlm-tabs>`,
		].join('\n');
		tree.write(TEMPLATE, template);

		await migrateTabsActivationGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(template);
		expect(info).not.toHaveBeenCalled();
	});

	it('writes it once: a second run changes nothing', async () => {
		tree.write(TEMPLATE, `<hlm-tabs tab="account"></hlm-tabs>`);

		await migrateTabsActivationGenerator(tree, { skipFormat: true });
		const once = tree.read(TEMPLATE, 'utf-8');
		await migrateTabsActivationGenerator(tree, { skipFormat: true });

		expect(once).toBe(`<hlm-tabs activationMode="automatic" tab="account"></hlm-tabs>`);
		expect(tree.read(TEMPLATE, 'utf-8')).toBe(once);
	});

	it('changes nothing on 1.x, where the tabs select on focus by default', async () => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^1.11.0' } }));
		const template = `<hlm-tabs tab="account"></hlm-tabs>`;
		tree.write(TEMPLATE, template);

		await migrateTabsActivationGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(template);
	});

	it('on 1.x, migrates a component that already imports tabs-next', async () => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^1.11.0' } }));
		tree.write(
			COMPONENT,
			`import { HlmTabsImports } from '@spartan-ng/helm/tabs-next';\n@Component({ template: '<hlm-tabs></hlm-tabs>' })\nexport class App {}\n`,
		);

		await migrateTabsActivationGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toContain('<hlm-tabs activationMode="automatic"></hlm-tabs>');
	});

	it('records the migration, and still runs when asked by hand in a workspace that started on 2.0', async () => {
		tree.write(TEMPLATE, `<hlm-tabs tab="account"></hlm-tabs>`);
		await migrateTabsActivationGenerator(tree, { skipFormat: true });
		expect(readJson(tree, 'components.json').appliedMigrations).toEqual(['tabs-activation']);

		writeJson(tree, 'components.json', {
			appliedMigrations: ['accordion-arrow-keys', 'resizable-sizes', 'tabs-activation'],
		});
		const fresh = 'apps/app/src/app/fresh.component.html';
		tree.write(fresh, `<div brnTabs="a"></div>`);
		await migrateTabsActivationGenerator(tree, { skipFormat: true });
		expect(tree.read(fresh, 'utf-8')).toBe(`<div brnTabs="a" activationMode="automatic"></div>`);
	});

	it('rewrites the usages of a wrapper that exposes the input, and warns about one that hides it', async () => {
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		tree.write(
			'apps/app/src/app/wrappers.ts',
			[
				`import { BrnTabs } from '@spartan-ng/brain/tabs';`,
				`@Directive({ selector: 'open-tabs', hostDirectives: [{ directive: BrnTabs, inputs: ['activationMode'] }] })`,
				`export class OpenTabs {}`,
				`@Directive({ selector: 'closed-tabs', hostDirectives: [BrnTabs] })`,
				`export class ClosedTabs {}`,
			].join('\n'),
		);
		tree.write(TEMPLATE, `<open-tabs></open-tabs>\n<closed-tabs></closed-tabs>`);

		await migrateTabsActivationGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(
			`<open-tabs activationMode="automatic"></open-tabs>\n<closed-tabs></closed-tabs>`,
		);
		expect(warn).toHaveBeenCalledTimes(1);
		expect(warn.mock.calls[0][0]).toContain('apps/app/src/app/wrappers.ts:4 ClosedTabs hosts BrnTabs');
		expect(tree.exists('components.json')).toBe(false);
		warn.mockRestore();
	});
});
