import { logger, readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { migrateFieldFormsGenerator } from './generator';

const COMPONENT = 'apps/app/src/app/profile.component.ts';
const TEMPLATE = 'apps/app/src/app/profile.component.html';
const APP_CONFIG = 'apps/app/src/app/app.config.ts';

const ONE_X = [
	`import { Component } from '@angular/core';`,
	`import { BrnLabel } from '@spartan-ng/brain/label';`,
	`import { provideErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@spartan-ng/brain/forms';`,
	`import { HlmFieldImports } from '@spartan-ng/helm/field';`,
	`import { HlmInputImports } from '@spartan-ng/helm/input';`,
	``,
	`@Component({`,
	`	imports: [BrnLabel, HlmFieldImports, HlmInputImports],`,
	`	providers: [provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher)],`,
	`	templateUrl: './profile.component.html',`,
	`})`,
	`export class Profile {}`,
	``,
].join('\n');

const MIGRATED = [
	`import { Component } from '@angular/core';`,
	`import { BrnFieldLabel, provideBrnFieldConfig } from '@spartan-ng/brain/field-next';`,
	`import { HlmFieldImports } from '@spartan-ng/helm/field-next';`,
	`import { HlmInputImports } from '@spartan-ng/helm/input-next';`,
	``,
	`@Component({`,
	`	imports: [BrnFieldLabel, HlmFieldImports, HlmInputImports],`,
	`	providers: [provideBrnFieldConfig({ validationMode: 'onChange' })],`,
	`	templateUrl: './profile.component.html',`,
	`})`,
	`export class Profile {}`,
	``,
].join('\n');

const CONFIG = [
	`import { ApplicationConfig } from '@angular/core';`,
	``,
	`export const appConfig: ApplicationConfig = {`,
	`	providers: [provideRouter(routes)],`,
	`};`,
	``,
].join('\n');

describe('migrate-field-forms generator', () => {
	let tree: Tree;
	let info: ReturnType<typeof vi.spyOn>;
	let warn: ReturnType<typeof vi.spyOn>;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
		info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);
		warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
	});

	afterEach(() => {
		info.mockRestore();
		warn.mockRestore();
	});

	it('rewrites the imports, the matcher, the label selector and the application config', async () => {
		tree.write(COMPONENT, ONE_X);
		tree.write(TEMPLATE, `<div hlmField><label brnLabel for="name">Name</label><input hlmInput id="name" /></div>`);
		tree.write(APP_CONFIG, CONFIG);

		await migrateFieldFormsGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toBe(MIGRATED);
		expect(tree.read(TEMPLATE, 'utf-8')).toBe(
			`<div hlmField><label brnFieldLabel for="name">Name</label><input hlmInput id="name" /></div>`,
		);
		expect(tree.read(APP_CONFIG, 'utf-8')).toBe(
			[
				`import { ApplicationConfig } from '@angular/core';`,
				`import { provideBrnFieldConfig } from '@spartan-ng/brain/field-next';`,
				``,
				`export const appConfig: ApplicationConfig = {`,
				`	providers: [provideRouter(routes), provideBrnFieldConfig({ validationMode: 'onBlur' })],`,
				`};`,
				``,
			].join('\n'),
		);
		expect(info.mock.calls.map((call) => String(call[0]).split(' ').at(-1)).sort()).toEqual(
			[APP_CONFIG, COMPONENT, TEMPLATE].sort(),
		);
		expect(warn).not.toHaveBeenCalled();
		expect(readJson(tree, 'components.json').appliedMigrations).toEqual(['field-forms']);
	});

	it('moves the 1.x textarea and reports the one it has to leave', async () => {
		const left = 'apps/app/src/app/message.directive.ts';
		const hosted = `import { BrnTextarea } from '@spartan-ng/brain/textarea';\n@Directive({ hostDirectives: [{ directive: BrnTextarea, inputs: ['id'] }] })\nexport class Message {}\n`;
		tree.write(
			COMPONENT,
			`import { HlmTextareaImports } from '@spartan-ng/helm/textarea';\nexport const a = HlmTextareaImports;\n`,
		);
		tree.write(left, hosted);

		await migrateFieldFormsGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toBe(
			`import { HlmTextareaImports } from '@spartan-ng/helm/textarea-next';\nexport const a = HlmTextareaImports;\n`,
		);
		expect(tree.read(left, 'utf-8')).toBe(hosted);
		expect(warn.mock.calls.map((call) => call[0])).toEqual([
			expect.stringContaining(`${left}:1 import from`),
			expect.stringMatching(/:2 hostDirectives entry of BrnTextarea.*\[textarea-1x:host-directive-inputs\]/),
		]);
		expect(tree.exists('components.json')).toBe(false);
	});

	it('writes it once: a second run changes nothing', async () => {
		tree.write(COMPONENT, ONE_X);
		tree.write(APP_CONFIG, CONFIG);

		await migrateFieldFormsGenerator(tree, { skipFormat: true });
		const component = tree.read(COMPONENT, 'utf-8');
		const config = tree.read(APP_CONFIG, 'utf-8');
		info.mockClear();
		await migrateFieldFormsGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toBe(component);
		expect(tree.read(APP_CONFIG, 'utf-8')).toBe(config);
		expect(info).not.toHaveBeenCalled();
	});

	it('warns about what it cannot rewrite and leaves it', async () => {
		const text = `import { BrnFieldA11yService, BrnField } from '@spartan-ng/brain/field';\nexport const a = [BrnFieldA11yService, BrnField];\n`;
		tree.write(COMPONENT, text);

		await migrateFieldFormsGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toBe(text);
		expect(warn.mock.calls.map((call) => call[0])).toEqual(
			expect.arrayContaining([
				expect.stringContaining('[field-1x:entry-points]'),
				expect.stringContaining('[field-1x:brn-field-a11y-service]'),
			]),
		);
		expect(tree.exists('components.json')).toBe(false);
	});

	it('changes nothing in a project without 1.x field code', async () => {
		const text = `import { BrnFieldImports } from '@spartan-ng/brain/field-next';\nexport const a = BrnFieldImports;\n`;
		tree.write(COMPONENT, text);
		tree.write(APP_CONFIG, CONFIG);

		await migrateFieldFormsGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toBe(text);
		expect(tree.read(APP_CONFIG, 'utf-8')).toBe(CONFIG);
		expect(info).not.toHaveBeenCalled();
	});

	it('changes nothing on 1.x, where the 1.x field stays', async () => {
		setBrainVersion('^1.11.0');
		tree.write(COMPONENT, ONE_X);
		tree.write(APP_CONFIG, CONFIG);

		await migrateFieldFormsGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toBe(ONE_X);
		expect(tree.read(APP_CONFIG, 'utf-8')).toBe(CONFIG);
	});

	it('still runs when asked by hand in a workspace that started on 2.0', async () => {
		writeJson(tree, 'components.json', { appliedMigrations: ['field-forms', 'resizable-sizes', 'tabs-activation'] });
		tree.write(COMPONENT, ONE_X);

		await migrateFieldFormsGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toBe(MIGRATED);
	});

	it('still runs when asked by hand in a workspace marked as started on 2.0 (startedOn)', async () => {
		writeJson(tree, 'components.json', { startedOn: '2' });
		tree.write(COMPONENT, ONE_X);

		await migrateFieldFormsGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toBe(MIGRATED);
	});
});
