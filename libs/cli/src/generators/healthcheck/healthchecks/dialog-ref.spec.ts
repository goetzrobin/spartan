import { type Tree, updateJson, workspaceRoot } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { join } from 'node:path';
import { HealthcheckStatus } from '../healthchecks';
import dialogMap from '../migrations/dialog-1x.json';
import dialogExamples from '../migrations/examples/dialog-1x.json';
import sheetExamples from '../migrations/examples/sheet-1x.json';
import sheetMap from '../migrations/sheet-1x.json';
import { runHealthcheck } from '../utils/runner';
import { DIALOG_REF_ROW, dialogRefHealthcheck } from './dialog-ref';

const TEMPLATE = 'libs/my-lib/src/example.component.html';
const COMPONENT = 'libs/my-lib/src/example.component.ts';

describe('dialog reference healthcheck', () => {
	let tree: Tree;

	const run = () => runHealthcheck(tree, dialogRefHealthcheck, '@spartan-ng/helm');
	const fix = async (file: string) => {
		if (!('fix' in dialogRefHealthcheck)) throw new Error('Expected the healthcheck to be fixable.');
		await dialogRefHealthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
		return tree.read(file, 'utf-8') ?? '';
	};
	const expectUntouched = async (text: string) => {
		tree.write(TEMPLATE, text);
		expect((await run()).status).toBe(HealthcheckStatus.Success);
		expect(await fix(TEMPLATE)).toBe(text);
	};
	const expectReported = async (text: string) => {
		tree.write(TEMPLATE, text);
		const report = await run();
		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.fixable).toBe(false);
		expect(report.issues?.[0].details).toContain(`${TEMPLATE}:1 `);
		expect(await fix(TEMPLATE)).toBe(text);
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': '^2.0.0' } }));
		tree.write(COMPONENT, `export class Example {}`);
	});

	it.each([
		['dialog', dialogMap],
		['sheet', sheetMap],
	])('reads its row from the %s map', (_, map) => {
		expect(map.rows.find((row) => row.id === DIALOG_REF_ROW)).toMatchObject({ by: 'script', example: 'root-ref' });
	});

	it.each([
		['<hlm-dialog #d></hlm-dialog>{{ d.open() }}', '<hlm-dialog #d="brnDialog"></hlm-dialog>{{ d.api.open() }}'],
		[
			'<hlm-dialog #d="hlmDialog"><a (click)="d.close()"></a></hlm-dialog>',
			'<hlm-dialog #d="brnDialog"><a (click)="d.api.close()"></a></hlm-dialog>',
		],
		[
			'<div brnDialog #d="brnDialog"><a (click)="x(); d.close( )"></a></div>',
			'<div brnDialog #d="brnDialog"><a (click)="x(); d.api.close( )"></a></div>',
		],
		['<hlm-sheet #s></hlm-sheet>{{ s.open() }}', '<hlm-sheet #s="brnSheet"></hlm-sheet>{{ s.api.open() }}'],
		[
			'<hlm-sheet #s="hlmSheet" side="right"><a (click)="s.close()"></a></hlm-sheet>',
			'<hlm-sheet #s="brnSheet" side="right"><a (click)="s.api.close()"></a></hlm-sheet>',
		],
		[
			'<hlm-alert-dialog #ask><a (click)="ask.close()"></a><a (click)="ask.open()"></a></hlm-alert-dialog>',
			'<hlm-alert-dialog #ask="brnAlertDialog"><a (click)="ask.api.close()"></a><a (click)="ask.api.open()"></a></hlm-alert-dialog>',
		],
	])('moves open and close to the api: %s', async (before, after) => {
		tree.write(TEMPLATE, before);

		expect((await run()).fixable).toBe(true);
		expect(await fix(TEMPLATE)).toBe(after);
		expect((await run()).status).toBe(HealthcheckStatus.Success);
		expect(await fix(TEMPLATE)).toBe(after);
	});

	it('the 1.x and the 2.0 examples compile with strict templates', async () => {
		const { performCompilation, readConfiguration } = await import('@angular/compiler-cli');
		const { options } = readConfiguration(join(workspaceRoot, 'apps/app/tsconfig.json'));
		const { diagnostics } = performCompilation({
			rootNames: ['dialog', 'sheet'].flatMap((component) =>
				['before', 'after'].map((which) =>
					join(workspaceRoot, `apps/app/src/migration-examples/${component}/root-ref.${which}.ts`),
				),
			),
			options: { ...options, noEmit: true, composite: false, strictTemplates: true },
		});
		expect(diagnostics.map(({ messageText }) => messageText)).toEqual([]);
	});

	it.each([
		['dialog', dialogExamples],
		['sheet', sheetExamples],
	])('rewrites the calls of the %s example; the imports are not its work', async (_, examples) => {
		const { before, after } = examples['root-ref'];
		tree.write(COMPONENT, before);

		expect(await fix(COMPONENT)).toBe(after.replaceAll("-next';", "';"));
	});

	it.each([
		[
			'the sheet close of the 1.x docs, whose result the closed output emits',
			'<hlm-sheet #s><a (click)="s.close({})"></a></hlm-sheet>',
		],
		['a close with a result', '<hlm-dialog #d><a (click)="d.close(1)"></a></hlm-dialog>'],
		['a reference that is passed on', '<hlm-dialog #d><a (click)="d.close(); x(d)"></a></hlm-dialog>'],
		['two references with one name', '<hlm-dialog #d></hlm-dialog><a #d (click)="d.close()"></a>'],
	])('reports %s and leaves it alone', async (_, template) => {
		await expectReported(template);
	});

	it.each([
		['hlm-dialog', 'brnDialog'],
		['hlm-sheet', 'brnSheet'],
		['hlm-alert-dialog', 'brnAlertDialog'],
	])('names the directive of <%s> in the message', async (element, directive) => {
		tree.write(TEMPLATE, `<${element} #root><a (click)="root.close(1)"></a></${element}>`);
		const details = (await run()).issues?.[0].details ?? '';
		const named = new Set(details.match(/brn\w+/g));

		expect(named).toEqual(new Set([directive]));
		expect(details).toContain(`write \`#root="${directive}"\`, and call \`root.api.open()\` and \`root.api.close()\``);
	});

	it('reports a reference that the class reads', async () => {
		tree.write(COMPONENT, `export class Example { d = viewChild<HlmDialog>('d'); }`);

		await expectReported('<hlm-dialog #d><a (click)="d.close()"></a></hlm-dialog>');
	});

	it('reports a template without its class, which can read the reference', async () => {
		tree.delete(COMPONENT);

		await expectReported('<hlm-dialog #d><a (click)="d.close()"></a></hlm-dialog>');
	});

	it.each([
		['a reference that nothing calls', '<hlm-dialog #d></hlm-dialog>'],
		['a reference to the element', '<div brnDialog #d><a (click)="d.close()"></a></div>'],
		['a reference to something else', '<hlm-popover #d="hlmPopover"><a (click)="d.close()"></a></hlm-popover>'],
		['the 2.0 form', '<hlm-dialog #d="brnDialog"><a (click)="d.api.close()"></a></hlm-dialog>'],
	])('leaves %s alone', async (_, template) => {
		await expectUntouched(template);
	});
});
