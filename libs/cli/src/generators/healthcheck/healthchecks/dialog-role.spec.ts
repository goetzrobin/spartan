import { type Tree, updateJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import map from '../migrations/dialog-1x.json';
import { runHealthcheck } from '../utils/runner';
import { DIALOG_ROLE_ROW, dialogRoleHealthcheck } from './dialog-role';

const TEMPLATE = 'libs/my-lib/src/example.component.html';
const COMPONENT = 'libs/my-lib/src/example.component.ts';

describe('dialog role healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, dialogRoleHealthcheck, '@spartan-ng/helm');
	const fix = async (file: string) => {
		if (!('fix' in dialogRoleHealthcheck)) throw new Error('Expected the healthcheck to be fixable.');
		await dialogRoleHealthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
		return tree.read(file, 'utf-8') ?? '';
	};
	const expectRewritten = async (file: string, before: string, after: string) => {
		tree.write(file, before);
		const report = await run();
		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.fixable).toBe(true);
		expect(await fix(file)).toBe(after);
		expect((await run()).status).not.toBe(HealthcheckStatus.Failure);
		expect(await fix(file)).toBe(after);
	};
	const expectUntouched = async (file: string, text: string) => {
		tree.write(file, text);
		expect((await run()).status).toBe(HealthcheckStatus.Success);
		expect(await fix(file)).toBe(text);
	};
	const expectReported = async (file: string, text: string) => {
		tree.write(file, text);
		const report = await run();
		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.issues?.[0].details).toContain(`${file}:`);
		expect(await fix(file)).toBe(text);
		expect((await run()).status).toBe(HealthcheckStatus.Failure);
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	it('reads its row from the migration map', () => {
		expect(map.rows.find((row) => row.id === DIALOG_ROLE_ROW)).toMatchObject({ kind: 'input', by: 'script' });
	});

	it.each([
		['<hlm-dialog role="alertdialog">', '<hlm-dialog dialogRole="alertdialog">'],
		['<brn-dialog role="dialog" class="a">', '<brn-dialog dialogRole="dialog" class="a">'],
		['<div brnDialog role="alertdialog">', '<div brnDialog dialogRole="alertdialog">'],
		['<hlm-sheet role="alertdialog">', '<hlm-sheet dialogRole="alertdialog">'],
		['<section role="alertdialog" brnSheet>', '<section dialogRole="alertdialog" brnSheet>'],
		['<hlm-dialog [role]="role()">', '<hlm-dialog [dialogRole]="role()">'],
		['<hlm-dialog role="{{ role }}">', '<hlm-dialog dialogRole="{{ role }}">'],
	])('rewrites the template %s', async (before, after) => {
		await expectRewritten(TEMPLATE, before, after);
	});

	it('rewrites the template of a component, and no other text of its file', async () => {
		const file = (attribute: string) =>
			`const text = '<hlm-dialog role="dialog">';\n@Component({ template: \`<hlm-dialog ${attribute}="alertdialog" />\` })\nclass A {}\n`;
		await expectRewritten(COMPONENT, file('role'), file('dialogRole'));
	});

	it.each([
		'<div role="dialog">',
		'<button hlmDialogTrigger role="menuitem">',
		'<hlm-dialog-content role="alertdialog">',
		'<div brnDialog role="region">',
		'<div brnDialog [attr.role]="role()">',
		'<hlm-dialog dialogRole="alertdialog">',
		'<!-- <hlm-dialog role="alertdialog"> -->',
		'<div #hlmDialog role="dialog">',
		'<div (brnDialog)="a()" role="dialog">',
	])('leaves the template %s alone', async (text) => {
		await expectUntouched(TEMPLATE, text);
	});

	it.each([
		[
			"provideBrnDialogDefaultOptions({ role: 'alertdialog' });",
			"provideBrnDialogDefaultOptions({ dialogRole: 'alertdialog' });",
		],
		["provideBrnDialogDefaultOptions({ 'role': value });", 'provideBrnDialogDefaultOptions({ dialogRole: value });'],
		['provideBrnDialogDefaultOptions({ role });', 'provideBrnDialogDefaultOptions({ dialogRole: role });'],
		[
			"const o: Partial<BrnDialogOptions> = { role: 'dialog' };",
			"const o: Partial<BrnDialogOptions> = { dialogRole: 'dialog' };",
		],
		[
			"const o = { role: 'dialog' } satisfies Partial<HlmDialogOptions>;",
			"const o = { dialogRole: 'dialog' } satisfies Partial<HlmDialogOptions>;",
		],
		[
			"class A { private readonly _dialog = inject(HlmDialogService); run() { this._dialog.open(B, { role: 'alertdialog' }); } }",
			"class A { private readonly _dialog = inject(HlmDialogService); run() { this._dialog.open(B, { dialogRole: 'alertdialog' }); } }",
		],
		[
			"class A { constructor(private dialog: BrnDialogService) {} run() { this.dialog.open(B, vcr, { role: 'x' }, { role: 'dialog' }); } }",
			"class A { constructor(private dialog: BrnDialogService) {} run() { this.dialog.open(B, vcr, { role: 'x' }, { dialogRole: 'dialog' }); } }",
		],
		[
			"inject(HlmDialogService).open(B, { role: 'dialog' });",
			"inject(HlmDialogService).open(B, { dialogRole: 'dialog' });",
		],
		[
			"const dialog = inject(HlmDialogService); dialog.open(B, { context: { role: 'dialog' }, role: 'dialog' });",
			"const dialog = inject(HlmDialogService); dialog.open(B, { context: { role: 'dialog' }, dialogRole: 'dialog' });",
		],
		[
			"const o: Partial<BrnDialogDefaultOptions> = { role: 'dialog' };",
			"const o: Partial<BrnDialogDefaultOptions> = { dialogRole: 'dialog' };",
		],
		[
			"function o(): Partial<HlmDialogOptions> { return { role: 'alertdialog' }; }",
			"function o(): Partial<HlmDialogOptions> { return { dialogRole: 'alertdialog' }; }",
		],
		[
			"const o = (): Partial<HlmDialogOptions> => ({ role: 'alertdialog' });",
			"const o = (): Partial<HlmDialogOptions> => ({ dialogRole: 'alertdialog' });",
		],
		["provideBrnDialogConfig({ role: 'dialog' });", "provideBrnDialogConfig({ dialogRole: 'dialog' });"],
		[
			"class A { private _d?: HlmDialogService; run() { this._d!.open(B, { role: 'dialog' }); } }",
			"class A { private _d?: HlmDialogService; run() { this._d!.open(B, { dialogRole: 'dialog' }); } }",
		],
		[
			"class A { d = inject(HlmDialogService); run() { this.d.open(B, { role: 'dialog' }); } }\nclass C { d = inject(MatDialog); run() { this.d.open(B, { role: 'alertdialog' }); } }",
			"class A { d = inject(HlmDialogService); run() { this.d.open(B, { dialogRole: 'dialog' }); } }\nclass C { d = inject(MatDialog); run() { this.d.open(B, { role: 'alertdialog' }); } }",
		],
		[
			"const d = inject(HlmDialogService); function a(d: MatDialog) { d.open(B, { role: 'dialog' }); } d.open(B, { role: 'dialog' });",
			"const d = inject(HlmDialogService); function a(d: MatDialog) { d.open(B, { role: 'dialog' }); } d.open(B, { dialogRole: 'dialog' });",
		],
	])('rewrites the code %s', async (before, after) => {
		await expectRewritten(COMPONENT, before, after);
	});

	it.each([
		"const user = { role: 'admin' };",
		"menu.open(B, { role: 'dialog' });",
		"@Component({ selector: 'a', host: { role: 'dialog' } }) class A { private readonly _dialog = inject(HlmDialogService); }",
		"class A { private readonly _dialog = inject(HlmDialogService); run() { this._dialog.open(B, { context: { role: 'admin' } }); } }",
		"const dialog = inject(HlmDialogService); dialog.open(B, { context: { role: 'dialog' } });",
		"const c: { role: string; options: Partial<HlmDialogOptions> } = { role: 'admin', options: {} };",
		"const c: HlmDialogOptions<Ctx>['context'] = { role: 'admin' };",
		"const x: MatDialogConfig = { role: 'alertdialog' }; const d = inject(HlmDialogService);",
		"const x = { role: 'alertdialog' } satisfies MatDialogConfig; const d = inject(HlmDialogService);",
		"const d = inject(HlmDialogService); const x = (): MatDialogConfig => ({ role: 'alertdialog' });",
		"const d = inject(HlmDialogService); function x(): MatDialogConfig { return { role: 'alertdialog' }; }",
	])('leaves the code %s alone', async (text) => {
		await expectUntouched(COMPONENT, text);
	});

	it.each([
		"const dialog = inject(HlmDialogService); const options = { role: 'alertdialog' }; dialog.open(B, options);",
		"const options = { role: 'alertdialog' as const, contentClass: 'x' }; inject(HlmDialogService).open(B, options);",
		"const options = { role: 'alertdialog' } as const; inject(HlmDialogService).open(B, options);",
		"const options: Omit<HlmDialogOptions, 'context'> = { role: 'alertdialog' };",
		"const options = { role: 'alertdialog' }; provideBrnDialogDefaultOptions(options);",
		"const dialog = inject(HlmDialogService); dialog.open(B, wide ? { role: 'alertdialog' } : {});",
	])('reports the code %s, which it cannot rewrite, each time until it is changed', async (text) => {
		await expectReported(COMPONENT, text);
	});

	it.each(['<hlm-alert-dialog role="dialog">', '<div brnAlertDialog [role]="role()">'])(
		'reports %s, because the role of an alert dialog is fixed',
		async (text) => {
			await expectReported(TEMPLATE, text);
		},
	);

	it('is skipped on 1.x without a file that imports the rewrite', async () => {
		setBrainVersion('^1.0.0');
		tree.write(TEMPLATE, '<hlm-dialog role="alertdialog">');
		expect((await run()).status).toBe(HealthcheckStatus.Skipped);
		expect(await fix(TEMPLATE)).toBe('<hlm-dialog role="alertdialog">');
	});

	it.each(['dialog', 'sheet'])('visits a 1.x file that imports %s-next', async (primitive) => {
		setBrainVersion('^1.0.0');
		const file = (attribute: string) =>
			`import { A } from '@spartan-ng/helm/${primitive}-next';\n@Component({ template: '<hlm-${primitive} ${attribute}="alertdialog">' })\nclass C {}\n`;
		await expectRewritten(COMPONENT, file('role'), file('dialogRole'));
	});

	it.each([
		['sheet', '<hlm-dialog role="alertdialog">'],
		['alert-dialog', '<hlm-sheet role="alertdialog">'],
		['dialog', '<hlm-sheet role="alertdialog">'],
	])('leaves the 1.x dialogs of a file that imports only %s-next alone: %s', async (primitive, template) => {
		setBrainVersion('^1.0.0');
		await expectUntouched(
			COMPONENT,
			`import { A } from '@spartan-ng/helm/${primitive}-next';\n@Component({ template: '${template}' })\nclass C {}\n`,
		);
	});

	it('leaves the 1.x dialog service of a file that imports only sheet-next alone', async () => {
		setBrainVersion('^1.0.0');
		await expectUntouched(
			COMPONENT,
			"import { A } from '@spartan-ng/helm/sheet-next';\ninject(HlmDialogService).open(B, { role: 'alertdialog' });\n",
		);
	});
});
