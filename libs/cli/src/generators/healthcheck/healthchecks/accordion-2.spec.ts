import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import map from '../migrations/accordion-1x.json';
import { runHealthcheck } from '../utils/runner';
import { accordion2Healthcheck, ACCORDION_ARROW_KEYS_ROW, findAccordionArrowKeyMigrations } from './accordion-2';

const TEMPLATE = 'libs/my-lib/src/example.component.html';
const COMPONENT = 'libs/my-lib/src/example.component.ts';
const NEXT = `import { HlmAccordionImports } from '@spartan-ng/helm/accordion-next';\n`;
const ONE_X = `import { HlmAccordionImports } from '@spartan-ng/helm/accordion';\n`;

describe('accordion arrow keys healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, accordion2Healthcheck, '@spartan-ng/helm');
	const fix = async (file = TEMPLATE) => {
		if (!('fix' in accordion2Healthcheck)) throw new Error('Expected the accordion healthcheck to be fixable.');
		await accordion2Healthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
		return tree.read(file, 'utf-8') ?? '';
	};
	const rewrite = (text: string) => {
		tree.write(TEMPLATE, text);
		return fix();
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	it('reads its row from the migration map, which says the setting is ours and not Base UI’s', () => {
		const row = map.rows.find((candidate) => candidate.id === ACCORDION_ARROW_KEYS_ROW);
		expect(row?.by).toBe('script');
		expect(row?.step).toContain('arrowKeyNavigation');
		expect(row?.note).toContain('Base UI');
		expect(row?.note).toContain('is ours');
	});

	describe('writes the 1.x arrow keys on accordions that say nothing', () => {
		it.each([
			['<hlm-accordion type="multiple">', '<hlm-accordion arrowKeyNavigation type="multiple">'],
			['<hlm-accordion>', '<hlm-accordion arrowKeyNavigation>'],
			['<div hlmAccordion class="w-full">', '<div hlmAccordion arrowKeyNavigation class="w-full">'],
			['<div brnAccordion type="single">', '<div brnAccordion arrowKeyNavigation type="single">'],
			['<section brnAccordion>', '<section brnAccordion arrowKeyNavigation>'],
			['<div hlmAccordion brnAccordion>', '<div hlmAccordion arrowKeyNavigation brnAccordion>'],
			['<brn-accordion orientation="horizontal">', '<brn-accordion arrowKeyNavigation orientation="horizontal">'],
		])('%s', async (before, after) => {
			expect(await rewrite(`${before}<div brnAccordionItem></div>`)).toBe(`${after}<div brnAccordionItem></div>`);
		});

		it('in an inline template, on every accordion of the file, nested ones included', async () => {
			tree.write(
				COMPONENT,
				[
					NEXT,
					`@Component({`,
					`	template: \``,
					`		<hlm-accordion type="multiple" orientation="horizontal">`,
					`			<hlm-accordion-item>`,
					`				<hlm-accordion-trigger>A</hlm-accordion-trigger>`,
					`				<hlm-accordion-content>`,
					`					<div brnAccordion><div brnAccordionItem></div></div>`,
					`				</hlm-accordion-content>`,
					`			</hlm-accordion-item>`,
					`		</hlm-accordion>`,
					`	\`,`,
					`})`,
					`export class Example {}`,
				].join('\n'),
			);
			const fixed = await fix(COMPONENT);
			expect(fixed).toContain('<hlm-accordion arrowKeyNavigation type="multiple" orientation="horizontal">');
			expect(fixed).toContain('<div brnAccordion arrowKeyNavigation><div brnAccordionItem></div></div>');
			expect(fixed.match(/arrowKeyNavigation/g)).toHaveLength(2);
		});

		it('in an external template, when the opening tag spans lines', async () => {
			expect(await rewrite(`<hlm-accordion\n\ttype="multiple"\n\tclass="w-full"\n>\n</hlm-accordion>`)).toBe(
				`<hlm-accordion arrowKeyNavigation\n\ttype="multiple"\n\tclass="w-full"\n>\n</hlm-accordion>`,
			);
		});

		it('and leaves a file with nothing more to report', async () => {
			tree.write(TEMPLATE, `<hlm-accordion></hlm-accordion><div brnAccordion></div>`);
			await fix();
			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			expect(await fix()).toBe(
				`<hlm-accordion arrowKeyNavigation></hlm-accordion><div brnAccordion arrowKeyNavigation></div>`,
			);
		});
	});

	it('reports each unmigrated accordion with the file, the line and what changed', async () => {
		tree.write(
			TEMPLATE,
			`<section>\n  <hlm-accordion type="multiple"></hlm-accordion>\n  <div brnAccordion class="x"></div>\n</section>`,
		);

		const report = await run();

		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.fixable).toBe(true);
		expect(report.issues).toHaveLength(2);
		expect(report.issues?.[0].details).toContain(`${TEMPLATE}:2 <hlm-accordion: `);
		expect(report.issues?.[0].details).toContain('arrowKeyNavigation input is ours');
		expect(report.issues?.[0].details).toContain(`[${ACCORDION_ARROW_KEYS_ROW}]`);
		expect(report.issues?.[1].details).toContain(`${TEMPLATE}:3 <div brnAccordion: `);
	});

	describe('leaves alone', () => {
		it.each([
			['an accordion that has the arrow keys already', '<hlm-accordion arrowKeyNavigation></hlm-accordion>'],
			['an accordion that turns them off', '<hlm-accordion [arrowKeyNavigation]="false"></hlm-accordion>'],
			['a brain accordion that turns them off', '<div brnAccordion arrowKeyNavigation="false"></div>'],
			['a bound setting', '<div brnAccordion [arrowKeyNavigation]="keys()"></div>'],
			[
				'the parts of the accordion',
				'<div brnAccordionItem><h3><button brnAccordionTrigger></button></h3><div brnAccordionContent></div></div>',
			],
			[
				'the helm parts of the accordion',
				'<hlm-accordion-item><hlm-accordion-trigger></hlm-accordion-trigger><hlm-accordion-content /></hlm-accordion-item>',
			],
			['another element that names the accordion', '<my-panel accordion="a" (brnAccordionChange)="x()"></my-panel>'],
		])('%s', async (_, template) => {
			tree.write(TEMPLATE, template);
			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(await fix()).toBe(template);
		});

		it('only the accordions that say it, when a file has both', () => {
			const found = findAccordionArrowKeyMigrations(
				[
					`<hlm-accordion [arrowKeyNavigation]="false"><hlm-accordion-item /></hlm-accordion>`,
					`<hlm-accordion type="multiple"><hlm-accordion-item /></hlm-accordion>`,
					`<div brnAccordion arrowKeyNavigation></div>`,
				].join('\n'),
			);
			expect(found.map((finding) => [finding.line, finding.found])).toEqual([[2, '<hlm-accordion']]);
		});
	});

	describe('applies when the new accordion does', () => {
		it('is skipped on 1.x for a project that does not use accordion-next, and changes nothing', async () => {
			setBrainVersion('^1.11.0');
			tree.write(
				COMPONENT,
				`${ONE_X}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, '<hlm-accordion></hlm-accordion>');

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.reason).toContain('moves focus with the arrow keys by default');
			expect(await fix()).toBe('<hlm-accordion></hlm-accordion>');
		});

		it('on 1.x, rewrites the template of a component that imports accordion-next and no other', async () => {
			setBrainVersion('^1.11.0');
			const other = 'libs/my-lib/src/other.component.html';
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, '<hlm-accordion></hlm-accordion>');
			tree.write('libs/my-lib/src/other.component.ts', `${ONE_X}export class Other {}\n`);
			tree.write(other, '<hlm-accordion></hlm-accordion>');

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			expect(await fix()).toBe('<hlm-accordion arrowKeyNavigation></hlm-accordion>');
			expect(tree.read(other, 'utf-8')).toBe('<hlm-accordion></hlm-accordion>');
		});

		it('runs on a 2.0 prerelease', async () => {
			setBrainVersion('2.0.0-next.3');
			tree.write(TEMPLATE, '<div brnAccordion></div>');

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
		});
	});

	describe('runs once, for a workspace that comes from 1.x', () => {
		const BARE = '<hlm-accordion type="multiple"></hlm-accordion>';
		const FIXED = '<hlm-accordion arrowKeyNavigation type="multiple"></hlm-accordion>';
		const applied = () =>
			tree.exists('components.json') ? readJson(tree, 'components.json').appliedMigrations : undefined;

		it('flags and fixes an upgrading workspace, records it, and is clean on the second run', async () => {
			writeJson(tree, 'components.json', { componentsPath: 'libs/ui' });
			tree.write(TEMPLATE, BARE);

			const first = await run();
			expect(first.status).toBe(HealthcheckStatus.Failure);
			expect(first.fixable).toBe(true);
			expect(applied()).toBeUndefined();

			expect(await fix()).toBe(FIXED);
			expect(applied()).toEqual(['accordion-arrow-keys']);
			expect(readJson(tree, 'components.json').componentsPath).toBe('libs/ui');

			const second = await run();
			expect(second.status).toBe(HealthcheckStatus.Skipped);
			expect(second.reason).toContain('records this rewrite as applied');
		});

		it('leaves accordions written after the migration alone: they are written for 2.0', async () => {
			tree.write(TEMPLATE, BARE);
			await fix();
			const later = 'libs/my-lib/src/later.component.html';
			tree.write(later, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			await fix();
			expect(tree.read(later, 'utf-8')).toBe(BARE);
		});

		it('records an upgraded workspace that has nothing to rewrite, so accordions added later are not flagged', async () => {
			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(applied()).toEqual(['accordion-arrow-keys']);

			tree.write(TEMPLATE, BARE);
			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			expect(await fix()).toBe(BARE);
		});

		it('keeps the records of the other rewrites when it adds its own', async () => {
			writeJson(tree, 'components.json', { appliedMigrations: ['tabs-activation'] });
			tree.write(TEMPLATE, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			await fix();
			expect(applied()).toEqual(['accordion-arrow-keys', 'tabs-activation']);
		});

		it('skips a workspace whose components.json holds the list an earlier CLI wrote with this rewrite', async () => {
			writeJson(tree, 'components.json', {
				componentsPath: 'libs/ui',
				appliedMigrations: ['accordion-arrow-keys', 'resizable-sizes', 'tabs-activation'],
			});
			tree.write(TEMPLATE, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			expect(await fix()).toBe(BARE);
		});

		it('does not flag or rewrite a workspace that started on 2.0', async () => {
			writeJson(tree, 'components.json', {
				componentsPath: 'libs/ui',
				startedOn: '2',
			});
			tree.write(TEMPLATE, BARE);
			tree.write(COMPONENT, `${NEXT}@Component({ template: '<div brnAccordion></div>' })\nexport class Example {}\n`);

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.issues).toBeUndefined();
			expect(await fix()).toBe(BARE);
			expect(tree.read(COMPONENT, 'utf-8')).toContain('<div brnAccordion></div>');
		});

		it('records nothing on 1.x, where only the files that import accordion-next are handled', async () => {
			setBrainVersion('^1.11.0');
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			expect(await fix()).toBe(FIXED);
			expect(applied()).toBeUndefined();

			setBrainVersion('^2.0.0');
			const rest = 'libs/my-lib/src/rest.component.html';
			tree.write(rest, BARE);
			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			await fix();
			expect(tree.read(rest, 'utf-8')).toBe(FIXED);
			expect(tree.read(TEMPLATE, 'utf-8')).toBe(FIXED);
			expect(applied()).toEqual(['accordion-arrow-keys']);
		});
	});
});
