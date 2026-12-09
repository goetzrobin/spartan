import { logger, readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { migrateAccordionArrowKeysGenerator } from './generator';

const COMPONENT = 'apps/app/src/app/app.component.ts';
const TEMPLATE = 'apps/app/src/app/faq.component.html';

describe('migrate-accordion-arrow-keys generator', () => {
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
			`import { BrnAccordionImports } from '@spartan-ng/brain/accordion';`,
			`import { HlmAccordionImports } from '@spartan-ng/helm/accordion';`,
			`@Component({`,
			`	imports: [BrnAccordionImports, HlmAccordionImports],`,
			`	template: \``,
			...template.map((line) => `		${line}`),
			`	\`,`,
			`})`,
			`export class App {}`,
		].join('\n');

	it('writes the arrow keys on a helm accordion in an inline template', async () => {
		tree.write(
			COMPONENT,
			inline([
				`<hlm-accordion type="multiple" class="w-full">`,
				`	<hlm-accordion-item>`,
				`		<hlm-accordion-trigger>Question</hlm-accordion-trigger>`,
				`		<hlm-accordion-content>Answer</hlm-accordion-content>`,
				`	</hlm-accordion-item>`,
				`</hlm-accordion>`,
			]),
		);

		await migrateAccordionArrowKeysGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toContain(
			'<hlm-accordion arrowKeyNavigation type="multiple" class="w-full">',
		);
		expect(info).toHaveBeenCalledTimes(1);
		expect(info.mock.calls[0][0]).toContain(COMPONENT);
	});

	it('writes the arrow keys on a brain accordion in an inline template', async () => {
		tree.write(
			COMPONENT,
			inline([
				`<div brnAccordion type="single" orientation="horizontal">`,
				`	<div brnAccordionItem><h3><button brnAccordionTrigger>Question</button></h3></div>`,
				`</div>`,
			]),
		);

		await migrateAccordionArrowKeysGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toContain(
			'<div brnAccordion arrowKeyNavigation type="single" orientation="horizontal">',
		);
	});

	it('writes the arrow keys on helm and brain accordions in an external template', async () => {
		tree.write(
			TEMPLATE,
			[
				`<hlm-accordion>`,
				`	<hlm-accordion-item></hlm-accordion-item>`,
				`</hlm-accordion>`,
				`<section hlmAccordion type="multiple"></section>`,
				`<div brnAccordion></div>`,
			].join('\n'),
		);

		await migrateAccordionArrowKeysGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(
			[
				`<hlm-accordion arrowKeyNavigation>`,
				`	<hlm-accordion-item></hlm-accordion-item>`,
				`</hlm-accordion>`,
				`<section hlmAccordion arrowKeyNavigation type="multiple"></section>`,
				`<div brnAccordion arrowKeyNavigation></div>`,
			].join('\n'),
		);
	});

	it('leaves accordions that already set or bind the arrow keys, on or off, and reports nothing', async () => {
		const template = [
			`<hlm-accordion arrowKeyNavigation></hlm-accordion>`,
			`<hlm-accordion [arrowKeyNavigation]="false"></hlm-accordion>`,
			`<div brnAccordion [arrowKeyNavigation]="keys()"></div>`,
			`<div brnAccordion arrowKeyNavigation="false"></div>`,
		].join('\n');
		tree.write(TEMPLATE, template);

		await migrateAccordionArrowKeysGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(template);
		expect(info).not.toHaveBeenCalled();
	});

	it('writes it once: a second run changes nothing', async () => {
		tree.write(TEMPLATE, `<hlm-accordion type="multiple"></hlm-accordion>`);

		await migrateAccordionArrowKeysGenerator(tree, { skipFormat: true });
		const once = tree.read(TEMPLATE, 'utf-8');
		await migrateAccordionArrowKeysGenerator(tree, { skipFormat: true });

		expect(once).toBe(`<hlm-accordion arrowKeyNavigation type="multiple"></hlm-accordion>`);
		expect(tree.read(TEMPLATE, 'utf-8')).toBe(once);
	});

	it('changes nothing on 1.x, where the accordion has the arrow keys by default', async () => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^1.11.0' } }));
		const template = `<hlm-accordion></hlm-accordion>`;
		tree.write(TEMPLATE, template);

		await migrateAccordionArrowKeysGenerator(tree, { skipFormat: true });

		expect(tree.read(TEMPLATE, 'utf-8')).toBe(template);
		expect(tree.exists('components.json')).toBe(false);
	});

	it('on 1.x, migrates a component that already imports accordion-next', async () => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^1.11.0' } }));
		tree.write(
			COMPONENT,
			`import { HlmAccordionImports } from '@spartan-ng/helm/accordion-next';\n@Component({ template: '<hlm-accordion></hlm-accordion>' })\nexport class App {}\n`,
		);

		await migrateAccordionArrowKeysGenerator(tree, { skipFormat: true });

		expect(tree.read(COMPONENT, 'utf-8')).toContain('<hlm-accordion arrowKeyNavigation></hlm-accordion>');
	});

	it('records the migration, and still runs when asked by hand in a workspace that started on 2.0', async () => {
		tree.write(TEMPLATE, `<hlm-accordion></hlm-accordion>`);
		await migrateAccordionArrowKeysGenerator(tree, { skipFormat: true });
		expect(readJson(tree, 'components.json').appliedMigrations).toEqual(['accordion-arrow-keys']);

		writeJson(tree, 'components.json', {
			appliedMigrations: ['accordion-arrow-keys', 'resizable-sizes', 'tabs-activation'],
		});
		const fresh = 'apps/app/src/app/fresh.component.html';
		tree.write(fresh, `<div brnAccordion></div>`);
		await migrateAccordionArrowKeysGenerator(tree, { skipFormat: true });
		expect(tree.read(fresh, 'utf-8')).toBe(`<div brnAccordion arrowKeyNavigation></div>`);
	});
});
