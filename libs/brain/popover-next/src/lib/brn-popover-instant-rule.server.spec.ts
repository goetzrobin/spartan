import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

interface Declared {
	readonly name: string;
	readonly hostsPopover: boolean;
	readonly rule: string | null;
}

interface Scanned {
	readonly declared: readonly Declared[];
	readonly unclassified: readonly string[];
}

const brain = fileURLToPath(new URL('../../../', import.meta.url));
const helm = join(brain, '../helm');

function sourcesIn(directory: string): string[] {
	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) return sourcesIn(path);
		return entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts') ? [path] : [];
	});
}

function nextSources(root: string): string[] {
	return readdirSync(root)
		.filter((name) => name.endsWith('-next') && existsSync(join(root, name, 'src')))
		.flatMap((name) => sourcesIn(join(root, name, 'src')));
}

function property(object: ts.ObjectLiteralExpression, name: string): ts.Expression | null {
	for (const element of object.properties) {
		if (ts.isPropertyAssignment(element) && ts.isIdentifier(element.name) && element.name.text === name) {
			return element.initializer;
		}
	}
	return null;
}

function popoverNames(source: ts.SourceFile): ReadonlySet<string> {
	const names = new Set(['BrnPopover']);
	for (const statement of source.statements) {
		const bindings = ts.isImportDeclaration(statement) ? statement.importClause?.namedBindings : undefined;
		if (bindings === undefined || !ts.isNamedImports(bindings)) continue;
		for (const specifier of bindings.elements) {
			if ((specifier.propertyName ?? specifier.name).text === 'BrnPopover') names.add(specifier.name.text);
		}
	}
	return names;
}

const ANGULAR_PACKAGE = /^@angular\//;

function angularNames(source: ts.SourceFile): ReadonlySet<string> {
	const names = new Set<string>();
	for (const statement of source.statements) {
		if (!ts.isImportDeclaration(statement) || statement.importClause?.isTypeOnly) continue;
		if (!ts.isStringLiteral(statement.moduleSpecifier) || !ANGULAR_PACKAGE.test(statement.moduleSpecifier.text))
			continue;
		const bindings = statement.importClause?.namedBindings;
		if (bindings === undefined || !ts.isNamedImports(bindings)) continue;
		for (const specifier of bindings.elements) names.add(specifier.name.text);
	}
	return names;
}

function classNames(source: ts.SourceFile): ReadonlySet<string> {
	const names = new Set<string>();
	for (const statement of source.statements) {
		if (ts.isClassDeclaration(statement) && statement.name !== undefined) names.add(statement.name.text);
		if (!ts.isImportDeclaration(statement) || statement.importClause?.isTypeOnly) continue;
		const bindings = statement.importClause?.namedBindings;
		if (bindings === undefined || !ts.isNamedImports(bindings)) continue;
		for (const specifier of bindings.elements) names.add(specifier.name.text);
	}
	return names;
}

function ruleIn(providers: ts.Expression | null): string | null {
	if (providers === null || !ts.isArrayLiteralExpression(providers)) return null;
	for (const element of providers.elements) {
		if (!ts.isCallExpression(element) || !ts.isIdentifier(element.expression)) continue;
		if (element.expression.text !== 'provideBrnPopoverInstantRule') continue;
		const [rule] = element.arguments;
		return rule !== undefined && ts.isStringLiteral(rule) ? rule.text : 'not a literal';
	}
	return null;
}

function scan(path: string, text: string, classes: ReadonlySet<string>): Scanned {
	const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
	const popover = popoverNames(source);
	const local = classNames(source);
	const angular = angularNames(source);
	const unclassified: string[] = [];
	const hostsPopover = (name: string, element: ts.Expression): boolean => {
		const directive = ts.isObjectLiteralExpression(element) ? property(element, 'directive') : element;
		if (directive !== null && ts.isIdentifier(directive)) {
			if (popover.has(directive.text)) return true;
			if (local.has(directive.text) && classes.has(directive.text)) return false;
			if (angular.has(directive.text)) return false;
		}
		unclassified.push(`${path}: ${name} hosts ${element.getText(source)}`);
		return false;
	};
	const declared = source.statements.filter(ts.isClassDeclaration).flatMap((declaration) =>
		(ts.getDecorators(declaration) ?? []).flatMap((decorator) => {
			const call = decorator.expression;
			if (!ts.isCallExpression(call) || !ts.isIdentifier(call.expression)) return [];
			if (call.expression.text !== 'Directive' && call.expression.text !== 'Component') return [];
			const [options] = call.arguments;
			const name = declaration.name?.text ?? 'anonymous';
			if (options === undefined) return [{ name, hostsPopover: false, rule: null }];
			if (!ts.isObjectLiteralExpression(options)) {
				unclassified.push(`${path}: ${name} has options ${options.getText(source)}`);
				return [];
			}
			const hosts = property(options, 'hostDirectives');
			if (hosts !== null && !ts.isArrayLiteralExpression(hosts)) {
				unclassified.push(`${path}: ${name} hosts ${hosts.getText(source)}`);
			}
			const elements = hosts !== null && ts.isArrayLiteralExpression(hosts) ? hosts.elements : [];
			const hosted = elements.map((element) => hostsPopover(name, element));
			return [{ name, hostsPopover: hosted.includes(true), rule: ruleIn(property(options, 'providers')) }];
		}),
	);
	return { declared, unclassified };
}

const sources = [...nextSources(brain), ...nextSources(helm)].map((path) => ({
	path,
	text: readFileSync(path, 'utf8'),
}));
const classes = new Set(
	[...sourcesIn(brain), ...sourcesIn(helm)].flatMap((path) =>
		ts
			.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true)
			.statements.filter(ts.isClassDeclaration)
			.flatMap((declaration) => (declaration.name === undefined ? [] : [declaration.name.text])),
	),
);
const scanned = sources.map(({ path, text }) => scan(path, text, classes));
const declared = scanned.flatMap((file) => file.declared).sort((a, b) => a.name.localeCompare(b.name));

describe('the instant rule of every popover family', () => {
	it('classifies every host directive in the brain and helm -next libraries', () => {
		expect(sources.some(({ path }) => path.includes('/helm/popover-next/'))).toBe(true);
		expect(scanned.flatMap((file) => file.unclassified)).toEqual([]);
	});

	it('is provided by every directive that hosts BrnPopover, and names its rule', () => {
		const hosts = declared.filter((directive) => directive.hostsPopover);
		expect(Object.fromEntries(hosts.map((host) => [host.name, host.rule]))).toEqual({
			BrnAlertDialog: 'press-popup',
			BrnAutocomplete: 'press-popup',
			BrnCombobox: 'press-popup',
			BrnContextMenu: 'press-popup',
			BrnDatePicker: 'press-popup',
			BrnDialog: 'press-popup',
			BrnHoverCard: 'hover-popup',
			BrnMenu: 'press-popup',
			BrnMenubarMenu: 'menubar-popup',
			BrnNavigationMenu: 'none',
			BrnSelect: 'press-popup',
			BrnSubmenu: 'press-popup',
			BrnTooltip: 'hover-popup',
			HlmPopover: 'press-popup',
		});
	});

	it('is not provided by BrnPopover itself, and the bare popover gets its rule from BrnPopoverRoot', () => {
		expect(declared.filter((directive) => ['BrnPopover', 'BrnPopoverRoot'].includes(directive.name))).toEqual([
			{ name: 'BrnPopover', hostsPopover: false, rule: null },
			{ name: 'BrnPopoverRoot', hostsPopover: false, rule: 'press-popup' },
		]);
	});

	it('classifies a host directive imported from an Angular package, which cannot host BrnPopover', () => {
		const known = new Set<string>();
		const hosted = scan(
			'angular.ts',
			`import { RouterLink as Link } from '@angular/router';
			import { External } from 'some-library';
			@Directive({ selector: '[a]', hostDirectives: [{ directive: Link }] }) export class Linked {}
			@Directive({ selector: '[b]', hostDirectives: [External] }) export class Elsewhere {}`,
			known,
		);
		expect(hosted).toEqual({
			declared: [
				{ name: 'Linked', hostsPopover: false, rule: null },
				{ name: 'Elsewhere', hostsPopover: false, rule: null },
			],
			unclassified: ['angular.ts: Elsewhere hosts External'],
		});
	});

	it('follows an aliased BrnPopover import, and reports host directives it cannot classify', () => {
		const known = new Set(['Other']);
		const aliased = scan(
			'aliased.ts',
			`import { BrnPopover as Popup } from '@spartan-ng/brain/popover-next';
			@Directive({ selector: '[a]', hostDirectives: [{ directive: Popup }] }) export class Aliased {}`,
			known,
		);
		expect(aliased).toEqual({ declared: [{ name: 'Aliased', hostsPopover: true, rule: null }], unclassified: [] });
		const shared = scan(
			'shared.ts',
			`import { Other } from './other';
			const HOSTS = [{ directive: Other }];
			@Directive({ selector: '[b]', hostDirectives: HOSTS }) export class Shared {}
			@Directive({ selector: '[c]', hostDirectives: [...HOSTS, Other] }) export class Spread {}
			@Directive({ selector: '[d]', hostDirectives: [{ directive: HOSTS[0] }] }) export class Indexed {}
			@Directive(OPTIONS) export class Configured {}`,
			known,
		);
		expect(shared.unclassified).toEqual([
			'shared.ts: Shared hosts HOSTS',
			'shared.ts: Spread hosts ...HOSTS',
			'shared.ts: Indexed hosts { directive: HOSTS[0] }',
			'shared.ts: Configured has options OPTIONS',
		]);
	});
});
