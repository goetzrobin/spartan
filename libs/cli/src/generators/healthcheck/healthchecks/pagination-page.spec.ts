import { type Tree, updateJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import map from '../migrations/pagination-1x.json';
import { runHealthcheck } from '../utils/runner';
import { PAGINATION_PAGE_ROW, paginationPageHealthcheck } from './pagination-page';

const TEMPLATE = 'libs/my-lib/src/example.component.html';
const OTHER = 'libs/my-lib/src/other.component.html';
const COMPONENT = 'libs/my-lib/src/example.component.ts';

describe('pagination page healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, paginationPageHealthcheck, '@spartan-ng/helm');
	const fix = async (file: string) => {
		if (!('fix' in paginationPageHealthcheck)) throw new Error('Expected the healthcheck to be fixable.');
		await paginationPageHealthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
		return tree.read(file, 'utf-8') ?? '';
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	it('reads its row from the migration map', () => {
		expect(map.rows.find((row) => row.id === PAGINATION_PAGE_ROW)).toMatchObject({ kind: 'input', by: 'script' });
	});

	it.each([
		['<hlm-numbered-pagination [(currentPage)]="page" />', '<hlm-numbered-pagination [(page)]="page" />'],
		[
			'<hlm-numbered-pagination-query-params [currentPage]="currentPage()" [totalItems]="5" />',
			'<hlm-numbered-pagination-query-params [page]="currentPage()" [totalItems]="5" />',
		],
		[
			'<hlm-numbered-pagination currentPage="1" (currentPageChange)="go($event)" />',
			'<hlm-numbered-pagination page="1" (pageChange)="go($event)" />',
		],
	])('rewrites %s', async (before, after) => {
		tree.write(TEMPLATE, before);
		const report = await run();
		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.fixable).toBe(true);
		expect(await fix(TEMPLATE)).toBe(after);
		expect((await run()).status).toBe(HealthcheckStatus.Success);
		expect(await fix(TEMPLATE)).toBe(after);
	});

	it.each([
		'<my-pager [(currentPage)]="page" />',
		'<hlm-numbered-pagination #currentPage [(page)]="page" />',
		'<!-- <hlm-numbered-pagination currentPage="1" /> -->',
	])('leaves %s alone', async (template) => {
		tree.write(TEMPLATE, template);
		expect((await run()).status).toBe(HealthcheckStatus.Success);
		expect(await fix(TEMPLATE)).toBe(template);
	});

	it('before 2.0 visits only a file that imports pagination-next', async () => {
		setBrainVersion('^1.0.0');
		const old = '<hlm-numbered-pagination [(currentPage)]="page" />';
		const file = (attribute: string) =>
			`import { A } from '@spartan-ng/helm/pagination-next';\n@Component({ template: '<hlm-numbered-pagination ${attribute}="page" />' })\nclass C {}\n`;
		tree.write(OTHER, old);
		expect((await run()).status).toBe(HealthcheckStatus.Skipped);
		tree.write(COMPONENT, file('[(currentPage)]'));
		expect((await run()).status).toBe(HealthcheckStatus.Failure);
		expect(await fix(COMPONENT)).toBe(file('[(page)]'));
		expect(tree.read(OTHER, 'utf-8')).toBe(old);
	});
});
