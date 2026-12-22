import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { runHealthcheck } from '../utils/runner';
import { brainParts2Healthcheck } from './brain-parts-2';
import { fixable } from './fixable.test';
import { popover2Healthcheck } from './popover-2';

const ALIAS = '@spartan-ng/helm';
const PAGE = 'app/page.ts';
const page = (imports: string, template: string) =>
	`import { ${imports} } from '@spartan-ng/brain/popover';\n@Component({ imports: [${imports}], template: '${template}' })\nexport class Page {}\n`;

/** The brain content of a 1.x combobox or autocomplete stood on the template of a popover, and has its own portal in 2.0. */
describe.each(['Combobox', 'Autocomplete'])('the popover template of a 1.x brain %s', (name) => {
	const content = `brn${name}Content`;
	let tree: Tree;
	const detailsOf = async () => {
		const reports = [
			await runHealthcheck(tree, brainParts2Healthcheck, ALIAS),
			await runHealthcheck(tree, popover2Healthcheck, ALIAS),
		];
		return {
			details: reports.flatMap(({ issues }) => issues?.map((issue) => issue.details) ?? []),
			fixable: reports.some((report) => report.fixable),
		};
	};
	const fix = async (file = PAGE) => {
		await fixable(brainParts2Healthcheck).fix(tree, { importAlias: ALIAS });
		await fixable(popover2Healthcheck).fix(tree, { importAlias: ALIAS });
		return tree.read(file, 'utf-8');
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
	});

	it('goes to a person, with the parts of its own library', async () => {
		const text = page('BrnPopoverContent', `<div ${content} *brnPopoverContent></div>`);
		tree.write(PAGE, text);

		const report = await detailsOf();

		expect(report.fixable).toBe(false);
		expect(report.details).toHaveLength(2);
		for (const details of report.details) {
			expect(details).toContain(`*brn${name}Portal`);
			expect(details).toContain(`brn${name}Popup`);
			expect(details).not.toMatch(/PopoverPopup|PopoverPortal/);
		}
		expect(await fix()).toBe(text);
	});

	it('is found in a template file, where the component imports the list of parts', async () => {
		tree.write(
			'app/page.ts',
			"import { BrnPopoverImports } from '@spartan-ng/brain/popover';\n@Component({ imports: [BrnPopoverImports], templateUrl: './page.html' })\nexport class Page {}\n",
		);
		const html = `<div ${content} *brnPopoverContent="let c; class: \\'a\\'"></div>`.replaceAll("\\'", "'");
		tree.write('app/page.html', html);

		const { details } = await detailsOf();

		expect(details).toEqual([
			expect.stringMatching(new RegExp(`^app/page\\.html:1 \\*brnPopoverContent .*\\*brn${name}Portal`)),
		]);
		expect(await fix('app/page.html')).toBe(html);
	});

	it.each([
		['an ng-template around it', `<ng-template brnPopoverContent><p><div ${content}></div></p></ng-template>`, false],
		['an element around it', `<div *brnPopoverContent><div ${content}></div></div>`, false],
		['a container around it', `<ng-container *brnPopoverContent><div ${content}></div></ng-container>`, false],
		['a class in the template', `<div ${content} *brnPopoverContent="let c; class: x"></div>`, true],
		['a class on the ng-template', `<ng-template brnPopoverContent class="a"><b ${content}></b></ng-template>`, true],
	])('goes to a person with %s', async (_, template, hasClass) => {
		const text = page('BrnPopoverContent', template);
		tree.write(PAGE, text);

		const report = await detailsOf();

		expect(report.fixable).toBe(false);
		expect(report.details).toHaveLength(2);
		const step = report.details.find((details) => details?.includes(`remove brnPopover beside brn${name},`));
		expect(step).toContain(
			`on the element with ${content}, in place of that and of brnPopoverContent, import Brn${name}Portal and Brn${name}Popup,`,
		);
		expect(step?.includes('put the class of the template on that element')).toBe(hasClass);
		expect(step?.includes('remove the ng-template')).toBe(template.startsWith('<ng-template'));
		expect(report.details.join()).not.toMatch(/PopoverPopup|PopoverPortal/);
		expect(await fix()).toBe(text);
	});

	it.each([
		['with a helm portal inside', `<div brnPopover brn${name}><b ${content} *hlmPopoverPortal></b></div>`],
		['without a template inside', `<div brn${name}><b ${content}></b></div>`],
		['of helm', `<hlm-${name.toLowerCase()}><b ${content}></b></hlm-${name.toLowerCase()}>`],
	])('gives a popover around a whole one its own parts, %s', async (_, inner) => {
		tree.write(PAGE, page('BrnPopoverContent', `<div *brnPopoverContent>${inner}</div>`));

		expect((await detailsOf()).fixable).toBe(true);
		expect(await fix()).toContain(`template: '<div brnPopoverPopup *brnPopoverPortal>${inner}</div>'`);
	});

	it.each([
		`<hlm-${name.toLowerCase()}-multiple><b ${content}></b></hlm-${name.toLowerCase()}-multiple>`,
		`<div hlm${name}Search><b ${content}></b></div>`,
		`<hlm-${name.toLowerCase()}-search><b ${content}></b></hlm-${name.toLowerCase()}-search>`,
		`<div hlm${name}Multiple><b ${content}></b></div>`,
	])('knows the root of %s', async (inner) => {
		tree.write(PAGE, page('BrnPopoverContent', `<div *brnPopoverContent>${inner}</div>`));

		expect(await fix()).toContain(`<div brnPopoverPopup *brnPopoverPortal>${inner}</div>`);
	});

	it.each([
		`<div brn${name} *brnPopoverContent><b ${content}></b></div>`,
		`<hlm-${name.toLowerCase()} *brnPopoverContent />`,
	])('leaves a root on the popover template itself to a person: %s', async (template) => {
		tree.write(PAGE, page('BrnPopoverContent', template));

		const { details } = await detailsOf();

		expect(details.filter((text) => text?.includes('*brnPopoverContent'))).toEqual([
			expect.stringContaining(
				'put brnPopoverPopup and *brnPopoverPortal on a new element around this one, and remove *brnPopoverContent here',
			),
		]);
		expect(await fix()).toContain(template);
	});

	it.each([
		`<b #brn${name}><i ${content}></i></b>`,
		`<b brn${name}List><i ${content}></i></b>`,
		`<b hlm${name}Trigger><i ${content}></i></b>`,
	])('takes no root from %s', async (inner) => {
		const text = page('BrnPopoverContent', `<div *brnPopoverContent>${inner}</div>`);
		tree.write(PAGE, text);

		expect(await fix()).toBe(text);
	});

	it('is one for a person inside its own root, and beside a popover before it', async () => {
		const root = `<div brnPopover brn${name}><ng-template brnPopoverContent><b ${content}></b></ng-template></div>`;
		const html = `import { BrnPopoverContent } from '@spartan-ng/brain/popover';\n@Component({ imports: [BrnPopoverContent], template: '${root}' })\nexport class Page {}\n`;
		tree.write(PAGE, html);

		expect((await detailsOf()).fixable).toBe(false);
		expect(await fix()).toBe(html);

		tree.write(PAGE, page('BrnPopoverContent', `<div *brnPopoverContent></div><div ${content}></div>`));

		expect(await fix()).toContain(`'<div brnPopoverPopup *brnPopoverPortal></div><div ${content}></div>'`);
	});

	it('says nothing about the dialog around it', async () => {
		tree.write(
			PAGE,
			`import { BrnDialogContent } from '@spartan-ng/brain/dialog';\nimport { BrnPopoverContent } from '@spartan-ng/brain/popover';\n@Component({ imports: [BrnDialogContent, BrnPopoverContent], template: '<div *brnDialogContent><b ${content} *brnPopoverContent></b></div>' })\nexport class Page {}\n`,
		);

		const fixed = await fix();

		expect(fixed).toContain('imports: [BrnDialogPopup, BrnDialogPortal, BrnPopoverContent]');
		expect(fixed).toContain(`<div brnDialogPopup *brnDialogPortal><b ${content} *brnPopoverContent></b></div>`);
	});

	it('counts only for the nearest popover template', async () => {
		const inner = `<b ${content} *brnPopoverContent></b>`;
		tree.write(PAGE, page('BrnPopoverContent', `<div *brnPopoverContent>${inner}</div><i ${content}></i>`));

		expect(await fix()).toContain(
			`template: '<div brnPopoverPopup *brnPopoverPortal>${inner}</div><i ${content}></i>'`,
		);
	});

	it.each([
		['a helm content', '<i hlmPopoverContent *brnPopoverContent></i>', '<i hlmPopoverContent *hlmPopoverPortal></i>'],
		[
			'the ng-template of a popover',
			'<ng-template brnPopoverContent><i></i></ng-template>',
			'BrnPopoverPopup, BrnPopoverPortal',
		],
	])('keeps what a file does with %s', async (_, other, expected) => {
		const template = `<b ${content} *brnPopoverContent></b>`;
		tree.write(PAGE, page('BrnPopoverContent', `${template}${other}`));

		const fixed = await fix();

		expect(fixed).toContain(expected);
		expect(fixed).toContain(template);
	});

	it('stays beside a popover, which gets its own parts', async () => {
		tree.write(PAGE, page('BrnPopoverContent', `<b ${content} *brnPopoverContent></b><i *brnPopoverContent></i>`));

		expect(await fix()).toContain(
			`imports: [BrnPopoverPopup, BrnPopoverPortal], template: '<b ${content} *brnPopoverContent></b><i brnPopoverPopup *brnPopoverPortal></i>'`,
		);
	});

	it('changes nothing for a helm content that has the brain one too, or for a dialog', async () => {
		tree.write(PAGE, page('BrnPopoverContent', `<b ${content} hlm${name}Content *brnPopoverContent></b>`));
		tree.write(
			'app/dialog.ts',
			page('BrnDialogContent', `<b ${content} *brnDialogContent></b>`).replace('brain/popover', 'brain/dialog'),
		);

		expect(await fix()).toContain(`<b ${content} hlm${name}Content *hlmPopoverPortal></b>`);
		expect(tree.read('app/dialog.ts', 'utf-8')).toContain(`<b ${content} brnDialogPopup *brnDialogPortal></b>`);
	});

	it('takes a reference with the name of the content for no content', async () => {
		tree.write(PAGE, page('BrnPopoverContent', `<b #${content} *brnPopoverContent></b>`));

		expect(await fix()).toContain(`<b #${content} brnPopoverPopup *brnPopoverPortal></b>`);
	});
});
