import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

interface Declared {
	readonly name: string;
	readonly hostsPopover: boolean;
	readonly rule: string | null;
}

const brain = fileURLToPath(new URL('../../../', import.meta.url));

function sourcesIn(directory: string): string[] {
	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) return sourcesIn(path);
		return entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts') ? [path] : [];
	});
}

function property(object: ts.ObjectLiteralExpression, name: string): ts.Expression | null {
	for (const element of object.properties) {
		if (ts.isPropertyAssignment(element) && ts.isIdentifier(element.name) && element.name.text === name) {
			return element.initializer;
		}
	}
	return null;
}

function isBrnPopover(element: ts.Expression): boolean {
	if (ts.isIdentifier(element)) return element.text === 'BrnPopover';
	if (!ts.isObjectLiteralExpression(element)) return false;
	const directive = property(element, 'directive');
	return directive !== null && ts.isIdentifier(directive) && directive.text === 'BrnPopover';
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

function declaredIn(path: string): Declared[] {
	const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
	return source.statements.filter(ts.isClassDeclaration).flatMap((declaration) =>
		(ts.getDecorators(declaration) ?? []).flatMap((decorator) => {
			const call = decorator.expression;
			if (!ts.isCallExpression(call) || !ts.isIdentifier(call.expression)) return [];
			if (call.expression.text !== 'Directive' && call.expression.text !== 'Component') return [];
			const [options] = call.arguments;
			if (options === undefined || !ts.isObjectLiteralExpression(options)) return [];
			const hosts = property(options, 'hostDirectives');
			return [
				{
					name: declaration.name?.text ?? 'anonymous',
					hostsPopover: hosts !== null && ts.isArrayLiteralExpression(hosts) && hosts.elements.some(isBrnPopover),
					rule: ruleIn(property(options, 'providers')),
				},
			];
		}),
	);
}

const families = readdirSync(brain).filter((name) => name.endsWith('-next') && existsSync(join(brain, name, 'src')));
const declared = families
	.flatMap((family) => sourcesIn(join(brain, family, 'src')).flatMap(declaredIn))
	.sort((a, b) => a.name.localeCompare(b.name));

describe('the instant rule of every popover family', () => {
	it('is provided by every directive that hosts BrnPopover, and names its rule', () => {
		const hosts = declared.filter((directive) => directive.hostsPopover);
		expect(Object.fromEntries(hosts.map((host) => [host.name, host.rule]))).toEqual({
			BrnAlertDialog: 'press-popup',
			BrnContextMenu: 'press-popup',
			BrnDialog: 'press-popup',
			BrnHoverCard: 'hover-popup',
			BrnMenu: 'press-popup',
			BrnMenubarMenu: 'press-popup',
			BrnNavigationMenu: 'press-popup',
			BrnSubmenu: 'press-popup',
			BrnTooltip: 'hover-popup',
		});
	});

	it('is not provided by BrnPopover itself, and the bare popover gets its rule from BrnPopoverRoot', () => {
		expect(declared.filter((directive) => ['BrnPopover', 'BrnPopoverRoot'].includes(directive.name))).toEqual([
			{ name: 'BrnPopover', hostsPopover: false, rule: null },
			{ name: 'BrnPopoverRoot', hostsPopover: false, rule: 'press-popup' },
		]);
	});
});
