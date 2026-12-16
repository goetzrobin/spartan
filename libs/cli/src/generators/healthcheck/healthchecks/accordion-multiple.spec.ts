import { type Tree, updateJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import map from '../migrations/accordion-1x.json';
import { runHealthcheck } from '../utils/runner';
import { ACCORDION_MULTIPLE_ROW, accordionMultipleHealthcheck } from './accordion-multiple';

const TEMPLATE = 'libs/my-lib/src/example.component.html';
const COMPONENT = 'libs/my-lib/src/example.component.ts';

describe('accordion multiple healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, accordionMultipleHealthcheck, '@spartan-ng/helm');
	const fix = async () => {
		if (!('fix' in accordionMultipleHealthcheck)) throw new Error('Expected the healthcheck to be fixable.');
		await accordionMultipleHealthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
		return tree.read(TEMPLATE, 'utf-8') ?? '';
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	it('reads its row from the migration map', () => {
		expect(map.rows.find((row) => row.id === ACCORDION_MULTIPLE_ROW)).toMatchObject({ kind: 'input', by: 'script' });
	});

	it.each([
		['<hlm-accordion type="multiple" class="w-full">', '<hlm-accordion multiple class="w-full">'],
		['<hlm-accordion type="single" class="w-full">', '<hlm-accordion class="w-full">'],
		['<brn-accordion type="multiple">', '<brn-accordion multiple>'],
		['<hlm-accordion id=a type=multiple>', '<hlm-accordion id=a multiple>'],
		['<hlm-accordion id=a type=single/>', '<hlm-accordion id=a/>'],
		[`<div brnAccordion type='single'>`, '<div brnAccordion>'],
		['<section type="multiple" hlmAccordion>', '<section multiple hlmAccordion>'],
		[`<div brnAccordion [type]="'multiple'">`, '<div brnAccordion multiple>'],
		[`<div brnAccordion [type]="'single'">`, '<div brnAccordion>'],
		['<hlm-accordion\n\ttype="single"\n\tclass="w-full"\n>', '<hlm-accordion\n\tclass="w-full"\n>'],
	])('rewrites %s', async (before, after) => {
		tree.write(TEMPLATE, before);
		const report = await run();
		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.fixable).toBe(true);
		expect(await fix()).toBe(after);
		expect((await run()).status).not.toBe(HealthcheckStatus.Failure);
		expect(await fix()).toBe(after);
	});

	it.each([
		'<hlm-accordion [type]="type()">',
		`<div brnAccordion [type]="many ? 'multiple' : 'single'">`,
		'<hlm-accordion type="{{ type }}">',
	])('reports %s, which it cannot rewrite, each time until it is changed', async (template) => {
		tree.write(TEMPLATE, template);
		const report = await run();
		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.issues?.[0].details).toContain(`${TEMPLATE}:1 `);
		expect(report.issues?.[0].details).toContain('[multiple]');
		expect(await fix()).toBe(template);
		expect((await run()).status).toBe(HealthcheckStatus.Failure);
	});

	it.each([
		'<hlm-accordion multiple>',
		'<hlm-accordion>',
		'<hlm-toggle-group type="multiple">',
		'<!-- <hlm-accordion type="multiple"> -->',
		'<ol #hlmAccordion type="a">',
		'<hlm-accordion><input type="text" /><button brnAccordionTrigger type="button"></button></hlm-accordion>',
	])('leaves %s as it is', async (template) => {
		tree.write(TEMPLATE, template);
		expect((await run()).status).not.toBe(HealthcheckStatus.Failure);
		expect(await fix()).toBe(template);
	});

	it('is skipped on 1.x for a project that does not use accordion-next', async () => {
		setBrainVersion('^1.11.0');
		tree.write(COMPONENT, `@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`);
		tree.write(TEMPLATE, '<hlm-accordion type="multiple">');
		expect((await run()).status).toBe(HealthcheckStatus.Skipped);
		expect(await fix()).toBe('<hlm-accordion type="multiple">');
	});

	it('rewrites each template of a file, and no other text in it', async () => {
		const file = (type: string) =>
			`const text = '<hlm-accordion type="multiple">';\n@Component({ template: '<hlm-accordion ${type}>' })\nclass A {}\n@Component({ template: '<div brnAccordion ${type}>' })\nclass B {}\n`;
		tree.write(COMPONENT, file('type="multiple"'));
		tree.write(TEMPLATE, '');
		await fix();
		expect(tree.read(COMPONENT, 'utf-8')).toBe(file('multiple'));
	});
});
