import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import map from '../migrations/resizable-1x.json';
import { runHealthcheck } from '../utils/runner';
import { findResizableSizeMigrations, resizable2Healthcheck, RESIZABLE_SIZE_ROW } from './resizable-2';

const TEMPLATE = 'libs/my-lib/src/example.component.html';
const COMPONENT = 'libs/my-lib/src/example.component.ts';
const NEXT = `import { HlmResizableImports } from '@spartan-ng/helm/resizable-next';\n`;
const ONE_X = `import { HlmResizableImports } from '@spartan-ng/helm/resizable';\n`;

describe('resizable sizes healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, resizable2Healthcheck, '@spartan-ng/helm');
	const fix = async (file = TEMPLATE) => {
		if (!('fix' in resizable2Healthcheck)) throw new Error('Expected the resizable healthcheck to be fixable.');
		await resizable2Healthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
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

	it('reads its row from the migration map', () => {
		const row = map.rows.find((candidate) => candidate.id === RESIZABLE_SIZE_ROW);
		expect(row?.by).toBe('script');
		expect(row?.step).toContain('200px');
	});

	describe('rewrites a numeric size to a percentage', () => {
		it.each([
			['[defaultSize]="30"', 'defaultSize="30%"'],
			['[minSize]="20"', 'minSize="20%"'],
			['[maxSize]="75.5"', 'maxSize="75.5%"'],
			['[collapsedSize]="0"', 'collapsedSize="0%"'],
			["[defaultSize]=' 40 '", 'defaultSize="40%"'],
		])('%s on a panel', async (binding, expected) => {
			expect(await rewrite(`<hlm-resizable-panel ${binding} />`)).toBe(`<hlm-resizable-panel ${expected} />`);
		});

		it('on brn panels and attribute panels', async () => {
			const template = [
				`<brn-resizable-panel [defaultSize]="25"></brn-resizable-panel>`,
				`<div brnResizablePanel [minSize]="10"></div>`,
				`<section hlmResizablePanel [maxSize]="90"></section>`,
			].join('\n');
			expect(await rewrite(template)).toBe(
				[
					`<brn-resizable-panel defaultSize="25%"></brn-resizable-panel>`,
					`<div brnResizablePanel minSize="10%"></div>`,
					`<section hlmResizablePanel maxSize="90%"></section>`,
				].join('\n'),
			);
		});

		it('in an inline template, with every size of a panel', async () => {
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ template: \`<hlm-resizable-panel [defaultSize]="30" [minSize]="10" id="a" />\` })\nexport class Example {}\n`,
			);
			expect(await fix(COMPONENT)).toContain('<hlm-resizable-panel defaultSize="30%" minSize="10%" id="a" />');
		});

		it('in setInput and inputBinding calls of a file that uses the resizable', async () => {
			tree.write(
				COMPONENT,
				`${NEXT}fixture.componentRef.setInput('defaultSize', 30);\ncreateComponent(P, { bindings: [inputBinding("minSize", () => 12.5)] });\n`,
			);
			const fixed = await fix(COMPONENT);
			expect(fixed).toContain(`setInput('defaultSize', '30%')`);
			expect(fixed).toContain(`inputBinding("minSize", () => '12.5%')`);
		});

		it('and leaves a file with nothing more to report', async () => {
			tree.write(TEMPLATE, `<hlm-resizable-panel [defaultSize]="30" [maxSize]="80" />`);
			await fix();
			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
		});
	});

	describe('reports without guessing', () => {
		it('a binding that is not a literal, with the file, the line and what to do', async () => {
			tree.write(
				TEMPLATE,
				`<hlm-resizable-group>\n  <hlm-resizable-panel [defaultSize]="size()" />\n</hlm-resizable-group>`,
			);

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Failure);
			expect(report.fixable).toBe(false);
			expect(report.issues).toHaveLength(1);
			expect(report.issues?.[0].details).toContain(`${TEMPLATE}:2 [defaultSize]="size()": `);
			expect(report.issues?.[0].details).toContain('a number is pixels');
			expect(report.issues?.[0].details).toContain(`[defaultSize]="size() + '%'"`);
			expect(report.issues?.[0].details).toContain(`[${RESIZABLE_SIZE_ROW}]`);
			expect(await fix()).toContain('[defaultSize]="size()"');
		});

		it('a conditional binding and a setInput with a variable', () => {
			const found = findResizableSizeMigrations(
				`${ONE_X}<hlm-resizable-panel [minSize]="wide ? 20 : 10" />\nref.setInput('maxSize', limit);\n`,
			);
			expect(found.map((finding) => [finding.line, finding.found, finding.edits])).toEqual([
				[2, '[minSize]="wide ? 20 : 10"', undefined],
				[3, "setInput('maxSize', limit)", undefined],
			]);
		});

		it('a numeric size in an object literal of a file that uses the resizable', () => {
			const found = findResizableSizeMigrations(`${ONE_X}const panel = { defaultSize: 30, id: 'a' };\n`);
			expect(found.map((finding) => [finding.line, finding.found, finding.edits])).toEqual([
				[2, 'defaultSize: 30', undefined],
			]);
		});
	});

	describe('leaves alone', () => {
		it.each([
			['a size written as an attribute, already a percentage', '<hlm-resizable-panel defaultSize="30" />'],
			['a size with a unit', '<hlm-resizable-panel defaultSize="30%" minSize="200px" />'],
			['a string literal binding', `<hlm-resizable-panel [defaultSize]="'30'" [minSize]="'1rem'" />`],
			['a size input of another element', '<my-slider [minSize]="20" /><hlm-resizable-group [maxSize]="3" />'],
			['an attribute binding', '<hlm-resizable-panel [attr.defaultSize]="30" />'],
			['the group layout, which stays in percent', '<hlm-resizable-group [layout]="[30, 70]" />'],
		])('%s', async (_, template) => {
			expect(await rewrite(template)).toBe(template);
		});

		it('setInput and object literals in a file that does not use the resizable', () => {
			expect(findResizableSizeMigrations(`ref.setInput('minSize', 20);\nconst slider = { minSize: 20 };\n`)).toEqual(
				[],
			);
		});
	});

	describe('applies when the new resizable does', () => {
		it('is skipped on 1.x for a project that does not use resizable-next, and changes nothing', async () => {
			setBrainVersion('^1.11.0');
			tree.write(
				COMPONENT,
				`${ONE_X}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, '<hlm-resizable-panel [defaultSize]="30" />');

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.reason).toContain("'30%' would break it");
			expect(await fix()).toBe('<hlm-resizable-panel [defaultSize]="30" />');
		});

		it('on 1.x, rewrites the template of a component that imports resizable-next and no other', async () => {
			setBrainVersion('^1.11.0');
			const other = 'libs/my-lib/src/other.component.html';
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, '<hlm-resizable-panel [defaultSize]="30" />');
			tree.write('libs/my-lib/src/other.component.ts', `${ONE_X}export class Other {}\n`);
			tree.write(other, '<hlm-resizable-panel [defaultSize]="30" />');

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			expect(await fix()).toBe('<hlm-resizable-panel defaultSize="30%" />');
			expect(tree.read(other, 'utf-8')).toBe('<hlm-resizable-panel [defaultSize]="30" />');
		});

		it('runs on a 2.0 prerelease', async () => {
			setBrainVersion('2.0.0-next.3');
			tree.write(TEMPLATE, '<hlm-resizable-panel [defaultSize]="30" />');

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
		});
	});
	describe('runs once, for a workspace that comes from 1.x', () => {
		const NUMERIC = '<hlm-resizable-panel [defaultSize]="30" />';
		const applied = () =>
			tree.exists('components.json') ? readJson(tree, 'components.json').appliedMigrations : undefined;

		it('flags and fixes an upgrading workspace, records it, and is clean on the second run', async () => {
			writeJson(tree, 'components.json', { componentsPath: 'libs/ui' });
			tree.write(TEMPLATE, NUMERIC);

			const first = await run();
			expect(first.status).toBe(HealthcheckStatus.Failure);
			expect(first.fixable).toBe(true);
			expect(applied()).toBeUndefined();

			expect(await fix()).toBe('<hlm-resizable-panel defaultSize="30%" />');
			expect(applied()).toEqual(['resizable-sizes']);

			const second = await run();
			expect(second.status).toBe(HealthcheckStatus.Skipped);
			expect(second.reason).toContain('records this rewrite as applied');
		});

		it('leaves sizes written after the migration alone: there a number is pixels on purpose', async () => {
			tree.write(TEMPLATE, NUMERIC);
			await fix();
			const later = 'libs/my-lib/src/later.component.html';
			tree.write(later, '<hlm-resizable-panel [defaultSize]="240" />');

			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			await fix();
			expect(tree.read(later, 'utf-8')).toBe('<hlm-resizable-panel [defaultSize]="240" />');
		});

		it('keeps running while a binding it cannot rewrite is left, and records once it is gone', async () => {
			tree.write(TEMPLATE, '<hlm-resizable-panel [defaultSize]="size()" [minSize]="10" />');

			expect(await fix()).toBe('<hlm-resizable-panel [defaultSize]="size()" minSize="10%" />');
			expect(applied()).toBeUndefined();
			expect((await run()).status).toBe(HealthcheckStatus.Failure);

			tree.write(TEMPLATE, '<hlm-resizable-panel defaultSize="50%" minSize="10%" />');
			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(applied()).toEqual(['resizable-sizes']);
		});

		it('does not flag or rewrite a workspace that started on 2.0', async () => {
			writeJson(tree, 'components.json', {
				componentsPath: 'libs/ui',
				appliedMigrations: ['accordion-arrow-keys', 'resizable-sizes', 'tabs-activation'],
			});
			tree.write(TEMPLATE, '<hlm-resizable-panel [defaultSize]="240" [minSize]="size()" />');

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.issues).toBeUndefined();
			expect(await fix()).toBe('<hlm-resizable-panel [defaultSize]="240" [minSize]="size()" />');
		});

		it('records nothing on 1.x, where only the files that import resizable-next are handled', async () => {
			setBrainVersion('^1.11.0');
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, NUMERIC);

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			expect(await fix()).toBe('<hlm-resizable-panel defaultSize="30%" />');
			expect(applied()).toBeUndefined();
		});
	});
});
