import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';

const BRAIN = resolve(import.meta.dirname, '../../..');
const USE = /\bbehavior\.use\(\{/g;
const NAMED = /\bbehavior\.use\(\{\s*outsidePress: (\w+),/g;

const NAMES: Record<string, string> = {
	'alert-dialog-next': 'brnDragOutsidePress',
	'autocomplete-next': 'brnDragOutsidePress',
	'combobox-next': 'brnDragOutsidePress',
	'date-picker-next': 'brnDragOutsidePress',
	'dialog-next': 'brnDragOutsidePress',
	'hover-card-next': 'brnDragOutsidePress',
	'menu-next': 'brnDragOutsidePress',
	'navigation-menu-next': 'brnDragOutsidePress',
	'select-next': 'brnSloppyOutsidePress',
	'tooltip-next': 'brnDragOutsidePress',
};

const FOLLOWS_MENU = ['context-menu-next', 'menubar-next'];
const FOLLOWS_DIALOG = ['drawer-next', 'sheet-next'];

function filesOf(library: string): string[] {
	const src = join(BRAIN, library, 'src');
	return readdirSync(src, { recursive: true, encoding: 'utf8' })
		.filter((file) => file.endsWith('.ts') && !/\.(spec|test)\.ts$/.test(file))
		.map((file) => readFileSync(join(src, file), 'utf8'));
}

function hostedBy(source: string): Set<string> {
	const hosted = new Set<string>();
	const directiveOf = (entry: ts.Expression): ts.Expression | undefined => {
		if (!ts.isObjectLiteralExpression(entry)) return entry;
		const named = entry.properties.find((property) => property.name?.getText() === 'directive');
		return named !== undefined && ts.isPropertyAssignment(named) ? named.initializer : undefined;
	};
	const visit = (node: ts.Node): void => {
		if (
			ts.isPropertyAssignment(node) &&
			node.name.getText() === 'hostDirectives' &&
			ts.isArrayLiteralExpression(node.initializer)
		) {
			for (const entry of node.initializer.elements) hosted.add(directiveOf(entry)?.getText() ?? entry.getText());
		}
		ts.forEachChild(node, visit);
	};
	visit(ts.createSourceFile('library.ts', source, ts.ScriptTarget.Latest, true));
	return hosted;
}

const libraries = readdirSync(BRAIN, { withFileTypes: true })
	.filter((entry) => entry.isDirectory() && entry.name.endsWith('-next') && entry.name !== 'popover-next')
	.map(({ name }) => {
		const files = filesOf(name);
		const hosted = new Set(
			files.filter((file) => file.includes('hostDirectives')).flatMap((file) => [...hostedBy(file)]),
		);
		return { name, source: files.join('\n'), hosted };
	});

describe('the outside press policy of every library on the popover engine', () => {
	it('is named once in each library that calls behavior.use, and is the one listed here', () => {
		const named = libraries.flatMap(({ name, source }) => {
			const calls = source.match(USE)?.length ?? 0;
			return calls === 0 ? [] : [[name, calls, [...source.matchAll(NAMED)].map(([, policy]) => policy)]];
		});
		expect(named).toEqual(Object.entries(NAMES).map(([name, policy]) => [name, 1, [policy]]));
	});

	it('comes from the menu store in each library that hosts BrnPopover and names none', () => {
		const silent = libraries.filter(({ name, hosted }) => hosted.has('BrnPopover') && !(name in NAMES));
		expect(silent.map(({ name }) => name)).toEqual(FOLLOWS_MENU);
		for (const { source } of silent) expect(source).toContain('provideBrnMenuStore(');
	});

	it('comes from the dialog in each library that hosts BrnDialog', () => {
		const onDialog = libraries.filter(({ hosted }) => hosted.has('BrnDialog')).map(({ name }) => name);
		expect(onDialog).toEqual(FOLLOWS_DIALOG);
		expect(onDialog.filter((name) => name in NAMES)).toEqual([]);
	});

	it.each([
		'@Directive({ hostDirectives: [BrnPopover] }) class A {}',
		"@Directive({ hostDirectives: [{ directive: Other, inputs: ['a'] }, BrnPopover] }) class A {}",
		"@Directive({ hostDirectives: [{ inputs: ['a'], directive: BrnPopover }] }) class A {}",
	])('finds the popover in %s', (source) => {
		expect(hostedBy(source).has('BrnPopover')).toBe(true);
	});
});
