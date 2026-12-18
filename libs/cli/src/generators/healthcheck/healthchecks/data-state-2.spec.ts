import { type Tree, updateJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckSeverity, HealthcheckStatus } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { dataState2Healthcheck, findDataStateUses } from './data-state-2';

describe('data-state healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, dataState2Healthcheck, '@spartan-ng/helm');

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	it('finds Tailwind data-[state=...] variants and [data-state] selectors with their lines', () => {
		const text = [
			'<div class="p-2 data-[state=open]:block group-data-[state=checked]/item:text-red-500">',
			'</div>',
			'.item[data-state="on"] { color: red; }',
			"const open = element.querySelector('[data-state=closed]');",
			'<span class="data-open:block data-checked:text-red-500" data-open></span>',
		].join('\n');
		expect(findDataStateUses(text)).toEqual([
			{ line: 1, found: 'data-[state=open]:block' },
			{ line: 1, found: 'data-[state=checked]/item:text-red-500' },
			{ line: 3, found: '[data-state="on"]' },
			{ line: 4, found: '[data-state=closed]' },
		]);
	});

	it('reports each use in templates and styles as a warning that the health check cannot fix', async () => {
		tree.write('libs/my-lib/src/example.component.html', '<div class="data-[state=open]:block"></div>\n');
		tree.write('libs/my-lib/src/example.component.css', '\n.item[data-state=checked] { color: red; }\n');
		tree.write('libs/my-lib/src/plain.component.html', '<div class="data-open:block" data-state-like></div>\n');

		const report = await run();

		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.fixable).toBe(false);
		const details = report.issues?.map((issue) => issue.details) ?? [];
		expect(details).toHaveLength(2);
		expect(details).toEqual(
			expect.arrayContaining([
				expect.stringMatching(
					/^libs\/my-lib\/src\/example\.component\.css:2 \[data-state=checked\] reads data-state\. /,
				),
				expect.stringMatching(
					/^libs\/my-lib\/src\/example\.component\.html:1 data-\[state=open\]:block reads data-state\. /,
				),
			]),
		);
		for (const issue of report.issues ?? []) {
			expect(issue.severity).toBe(HealthcheckSeverity.Warning);
			expect(issue.details).toContain('Fix: `');
		}
	});

	it('leaves helm files and workspaces before 2.0 alone', async () => {
		tree.write('libs/ui/hlm-accordion.ts', '<div class="data-[state=open]:block"></div>\n');
		expect((await run()).status).toBe(HealthcheckStatus.Success);

		tree.write('libs/my-lib/src/example.component.html', '<div class="data-[state=open]:block"></div>\n');
		setBrainVersion('^1.0.0');
		const report = await run();
		expect(report.status).toBe(HealthcheckStatus.Skipped);
		expect(report.reason).toBe('Runs once @spartan-ng/brain is 2.0 or later.');
	});
});
