import ts from 'typescript';
import { helmImport } from '../../../utils/import-alias';
import type { BrainPart, BrainPartFinding, Edit } from './brain-parts';

/** How a template of the component uses the 1.x content of one library. */
export interface TemplateUse {
	/** The content sits on an element of its own, or on one with other directives. */
	brain: boolean;
	/** The content sits on the helm content. */
	helm: boolean;
	/** The template uses another brain part of the library. */
	otherParts: boolean;
}

/**
 * Who writes `*brnXContent` on a helm content:
 * - `move`: this health check, because the component imports the helm portal, or the 1.x brain names in lists only.
 * - `report`: a person, because a brain name is used in another way or the portal comes from another file.
 * - `elsewhere`: the older check that moves brain templates to helm, because the workspace is not on 2.0.
 */
export type HelmMove = 'move' | 'report' | 'elsewhere';

type UseKind = 'list' | 'host-list' | 'host-object' | 'shorthand' | 'type' | 'export' | 'declaration' | 'value';

interface Use {
	node: ts.Identifier;
	kind: UseKind;
}

interface BrainImport {
	statement: ts.ImportDeclaration;
	element: ts.ImportSpecifier;
	elements: ts.NodeArray<ts.ImportSpecifier>;
	imported: ReadonlySet<string>;
	local: string;
	uses: readonly Use[];
}

const PLACES: Readonly<Record<UseKind, string>> = {
	list: 'in a list',
	'host-list': 'in hostDirectives',
	'host-object': 'in hostDirectives',
	shorthand: 'as a value',
	type: 'as a type',
	export: 'in an export',
	declaration: 'as a name of your own',
	value: 'as a value',
};

const parse = (text: string) => ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest, true);
const isBrain = (module: string, library: string, released: boolean) =>
	module === `@spartan-ng/brain/${library}-next` || (released && module === `@spartan-ng/brain/${library}`);
const moduleOf = (node: ts.Expression | undefined) => (node !== undefined && ts.isStringLiteral(node) ? node.text : '');

function brainImports(source: ts.SourceFile, name: string, library: string, released: boolean): BrainImport[] {
	return source.statements.filter(ts.isImportDeclaration).flatMap((statement) => {
		const bindings = statement.importClause?.namedBindings;
		if (!isBrain(moduleOf(statement.moduleSpecifier), library, released)) return [];
		if (bindings === undefined || !ts.isNamedImports(bindings)) return [];
		const importedName = (element: ts.ImportSpecifier) => (element.propertyName ?? element.name).text;
		const imported = new Set(bindings.elements.map(importedName));
		return bindings.elements
			.filter((element) => importedName(element) === name)
			.map((element) => ({
				statement,
				element,
				elements: bindings.elements,
				imported,
				local: element.name.text,
				uses: usesOf(source, element.name.text, statement),
			}));
	});
}

function usesOf(source: ts.SourceFile, name: string, declaration: ts.Node): Use[] {
	const found: Use[] = [];
	const visit = (node: ts.Node): void => {
		if (node === declaration) return;
		if (ts.isIdentifier(node) && node.text === name) {
			const kind = kindOf(node);
			if (kind !== null) found.push({ node, kind });
		}
		ts.forEachChild(node, visit);
	};
	visit(source);
	return found;
}

/** How an identifier uses the name, or null when it is the name of a property and not the import. */
function kindOf(node: ts.Identifier): UseKind | null {
	const { parent } = node;
	if (ts.isExportSpecifier(parent)) return parent.parent.parent.moduleSpecifier === undefined ? 'export' : null;
	if (ts.isShorthandPropertyAssignment(parent)) return 'shorthand';
	if (ts.isPropertyAccessExpression(parent) && parent.name === node) return null;
	if (ts.isQualifiedName(parent) && parent.right === node) return null;
	if (ts.isBindingElement(parent) && parent.propertyName === node) return null;
	if (ts.isImportSpecifier(parent) && parent.propertyName === node) return null;
	if ('name' in parent && parent.name === node) return isMember(parent) ? null : 'declaration';
	if (ts.isTypeReferenceNode(parent)) return 'type';
	const hosts = isInHostDirectives(node);
	if (hosts && ts.isArrayLiteralExpression(parent)) return 'host-list';
	if (hosts && ts.isPropertyAssignment(parent)) return 'host-object';
	return ts.isArrayLiteralExpression(parent) && isPartsList(parent) ? 'list' : 'value';
}

/** Whether an array holds the parts of a component: `imports`, `exports` or the value of a constant. */
function isPartsList(list: ts.ArrayLiteralExpression): boolean {
	let parent: ts.Node = list.parent;
	while (
		ts.isArrayLiteralExpression(parent) ||
		ts.isAsExpression(parent) ||
		ts.isSatisfiesExpression(parent) ||
		ts.isParenthesizedExpression(parent)
	) {
		parent = parent.parent;
	}
	if (ts.isPropertyAssignment(parent)) return ['imports', 'exports'].includes(parent.name.getText());
	return ts.isVariableDeclaration(parent);
}

const isMember = (node: ts.Node) =>
	ts.isPropertyAssignment(node) ||
	ts.isPropertyDeclaration(node) ||
	ts.isPropertySignature(node) ||
	ts.isMethodDeclaration(node) ||
	ts.isMethodSignature(node) ||
	ts.isAccessor(node) ||
	ts.isEnumMember(node);

function isInHostDirectives(node: ts.Node): boolean {
	for (let parent = node.parent; parent !== undefined; parent = parent.parent) {
		if (ts.isPropertyAssignment(parent) && parent.name.getText() === 'hostDirectives') return true;
	}
	return false;
}

const isList = ({ kind }: Use) => kind === 'list';

const importsName = (source: ts.SourceFile, names: readonly string[]) =>
	source.statements.some((statement) => {
		const bindings = ts.isImportDeclaration(statement) ? statement.importClause?.namedBindings : undefined;
		return (
			bindings !== undefined &&
			ts.isNamedImports(bindings) &&
			bindings.elements.some((element) => names.includes(element.name.text))
		);
	});

const importsHelmPortal = (source: ts.SourceFile, part: BrainPart) =>
	importsName(source, [`Hlm${part.name}Imports`, `Hlm${part.portal}`]);

/** Who moves the helm content of a component, by how its TypeScript file imports the 1.x brain names. */
export function helmMoveOf(component: string, part: BrainPart, released: boolean): HelmMove {
	if (!released) return 'elsewhere';
	const source = parse(component);
	const found = [`Brn${part.from}`, `Brn${part.name}Imports`].flatMap((name) =>
		brainImports(source, name, part.library, released),
	);
	if (found.length === 0) return importsHelmPortal(source, part) ? 'move' : 'report';
	return found.every(({ uses }) => uses.length > 0 && uses.every(isList)) ? 'move' : 'report';
}

/** Replaces entries of an import or an array, and takes out those that are replaced by nothing. */
function listEdits(
	source: ts.SourceFile,
	elements: ts.NodeArray<ts.Node>,
	replaced: ReadonlyMap<ts.Node, string>,
): Edit[] {
	const start = (index: number) => elements[index].getStart(source);
	const end = (index: number) => elements[index].getEnd();
	const removed = (index: number) => replaced.get(elements[index]) === '';
	return elements.flatMap((element, index): Edit[] => {
		const text = replaced.get(element);
		if (text === undefined) return [];
		if (text !== '') return [{ start: start(index), end: end(index), text }];
		const isLastOfRun = index === elements.length - 1 || !removed(index + 1);
		if (!isLastOfRun) return [];
		let first = index;
		while (first > 0 && removed(first - 1)) first--;
		if (index < elements.length - 1) return [{ start: start(first), end: start(index + 1), text: '' }];
		return [{ start: first > 0 ? end(first - 1) : start(first), end: end(index), text: '' }];
	});
}

export interface SymbolContext {
	released: boolean;
	importAlias: string;
	templateUse: (part: BrainPart) => TemplateUse;
}

/** The 1.x names of brain content classes in a TypeScript file. */
export function findBrainSymbols(
	text: string,
	parts: readonly BrainPart[],
	context: SymbolContext,
): BrainPartFinding[] {
	const source = parse(text);
	const entries = new Map<ts.Node, string>();
	const extra: Edit[] = [];
	const reported: BrainPartFinding[] = [];
	const written: Omit<BrainPartFinding, 'edits'>[] = [];
	const statements = new Map<ts.ImportDeclaration, string[]>();
	const report = (node: ts.Node, found: string, step: string) =>
		reported.push({ start: node.getStart(source), found, text: step, edits: [] });

	const replaceIn = (found: BrainImport, specifiers: readonly string[], listed: readonly string[]) => {
		const type = found.element.isTypeOnly ? 'type ' : '';
		entries.set(found.element, specifiers.map((name) => `${type}${name}`).join(', '));
		for (const { node } of found.uses.filter(isList)) entries.set(node, listed.join(', '));
	};
	const addHelm = (found: BrainImport, part: BrainPart) => {
		const line = `import { Hlm${part.name}Imports } from '${helmImport(context.importAlias, part.library)}';`;
		const added = statements.get(found.statement) ?? [];
		if (!added.includes(line)) statements.set(found.statement, [...added, line]);
	};

	for (const part of parts) {
		const use = context.templateUse(part);
		const moves = use.helm && helmMoveOf(text, part, context.released) === 'move';
		const helmName = `Hlm${part.name}Imports`;
		const needsHelm = moves && !importsHelmPortal(source, part);
		const contents = brainImports(source, `Brn${part.from}`, part.library, context.released);

		for (const found of contents) {
			const old = `Brn${part.from}`;
			const renamed = `Brn${part.to}`;
			const isAliased = found.element.propertyName !== undefined;
			const own = isAliased ? found.local : renamed;
			const portal = part.portal === null ? [] : [`Brn${part.portal}`];
			if (use.helm && !moves) {
				if (context.released) report(found.element, old, helmStep(part));
				continue;
			}
			const unsure = found.uses.filter(({ kind }) =>
				part.portal === null ? kind === 'export' || kind === 'declaration' : kind !== 'list',
			);
			if (unsure.some(({ kind }) => kind === 'declaration')) {
				report(found.element, old, `is also a name of your own in this file. ${renameStep(part)}`);
				continue;
			}
			for (const { node, kind } of unsure) report(node, `${old} ${PLACES[kind]}`, stepFor(part, kind));
			const safe = found.uses.filter((each) => !unsure.includes(each));
			const isKept = unsure.length > 0;
			if (isKept && (safe.length === 0 || isAliased)) continue;

			const brainNames = moves && !use.brain ? [] : [own, ...portal];
			const listed = [...brainNames, ...(needsHelm ? [helmName] : [])];
			const specifiers = brainNames.map((name) => (name === own && isAliased ? `${renamed} as ${own}` : name));
			replaceIn(found, [...(isKept ? [old] : []), ...specifiers.filter((name) => !found.imported.has(name))], listed);
			if (needsHelm) addHelm(found, part);
			for (const { node, kind } of safe) {
				if (kind === 'shorthand') extra.push(replaceNode(source, node, `${node.text}: ${own}`));
				else if (kind !== 'list' && own !== node.text) extra.push(replaceNode(source, node, own));
			}
			written.push({
				start: found.element.getStart(source),
				found: old,
				text: `becomes ${listed.length > 0 ? listed.join(' with ') : 'part of the helm imports you have'}`,
			});
		}

		if (moves && !use.brain) {
			for (const found of brainImports(source, `Brn${part.name}Imports`, part.library, context.released)) {
				const kept = use.otherParts ? [found.local] : [];
				const added = needsHelm && contents.length === 0 ? [helmName] : [];
				if (kept.length > 0 && added.length === 0) continue;
				replaceIn(found, use.otherParts ? [found.element.getText(source)] : [], [...kept, ...added]);
				if (added.length > 0) addHelm(found, part);
				written.push({
					start: found.element.getStart(source),
					found: `Brn${part.name}Imports`,
					text: 'gives way to the helm imports of its content',
				});
			}
		}
		if (part.library === 'tabs') {
			for (const edit of hostInputs(source, part, context.released)) {
				extra.push(edit);
				written.push({
					start: edit.start,
					found: source.text.slice(edit.start, edit.end),
					text: `becomes ${edit.text}`,
				});
			}
		}
	}

	const edits = [...extra, ...entryEdits(source, entries, statements)];
	return [
		...reported,
		...reportedReferences(source, parts, context.released),
		...written.map((finding, index) => ({ ...finding, edits: index === 0 ? edits : [] })),
	];
}

const replaceNode = (source: ts.SourceFile, node: ts.Node, text: string): Edit => ({
	start: node.getStart(source),
	end: node.getEnd(),
	text,
});

function entryEdits(
	source: ts.SourceFile,
	entries: ReadonlyMap<ts.Node, string>,
	statements: ReadonlyMap<ts.ImportDeclaration, string[]>,
): Edit[] {
	const edits: Edit[] = [];
	const emptied = new Set<ts.Node>();
	for (const statement of source.statements.filter(ts.isImportDeclaration)) {
		const bindings = statement.importClause?.namedBindings;
		if (bindings === undefined || !ts.isNamedImports(bindings)) continue;
		const added = statements.get(statement) ?? [];
		if (bindings.elements.every((element) => entries.get(element) === '') && bindings.elements.length > 0) {
			emptied.add(bindings);
			const end = statement.getEnd();
			const lineBreak = added.length === 0 ? (/^\r?\n/.exec(source.text.slice(end))?.[0].length ?? 0) : 0;
			edits.push({ start: statement.getStart(source), end: end + lineBreak, text: added.join('\n') });
			continue;
		}
		edits.push(...listEdits(source, bindings.elements, entries));
		if (added.length > 0) {
			edits.push({
				start: statement.getEnd(),
				end: statement.getEnd(),
				text: added.map((line) => `\n${line}`).join(''),
			});
		}
	}
	const visit = (node: ts.Node): void => {
		if (ts.isArrayLiteralExpression(node)) edits.push(...listEdits(source, node.elements, entries));
		ts.forEachChild(node, visit);
	};
	visit(source);
	return edits;
}

/** `inputs: ['brnTabsContent: x']` of a tabs host directive: the 1.x value input is `value` in 2.0. */
function hostInputs(source: ts.SourceFile, part: BrainPart, released: boolean): Edit[] {
	const names = part.from === 'TabsContent' ? [part.from, 'TabsTrigger'] : [];
	return names.flatMap((name) =>
		brainImports(source, `Brn${name}`, part.library, released).flatMap(({ uses }) =>
			uses
				.filter(({ kind }) => kind === 'host-object')
				.flatMap(({ node }) => {
					const host = node.parent.parent;
					if (!ts.isObjectLiteralExpression(host)) return [];
					return host.properties.flatMap((property) => {
						if (!ts.isPropertyAssignment(property) || property.name.getText(source) !== 'inputs') return [];
						if (!ts.isArrayLiteralExpression(property.initializer)) return [];
						return property.initializer.elements.filter(ts.isStringLiteral).flatMap((input): Edit[] => {
							const [from, to = from] = input.text.split(':').map((side) => side.trim());
							if (from !== `brn${name}`) return [];
							const quote = input.getText(source)[0];
							return [replaceNode(source, input, `${quote}value: ${to}${quote}`)];
						});
					});
				}),
		),
	);
}

/** References that name a 1.x content class without a named import of it: re-exports, namespaces, dynamic imports. */
function reportedReferences(source: ts.SourceFile, parts: readonly BrainPart[], released: boolean): BrainPartFinding[] {
	const findings: BrainPartFinding[] = [];
	const loaded = new Set<string>();
	const collect = (node: ts.Node): void => {
		if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
			loaded.add(moduleOf(node.arguments[0]));
		}
		if (ts.isImportDeclaration(node)) {
			const bindings = node.importClause?.namedBindings;
			if (bindings !== undefined && ts.isNamespaceImport(bindings)) loaded.add(moduleOf(node.moduleSpecifier));
		}
		ts.forEachChild(node, collect);
	};
	collect(source);
	const isLoaded = (part: BrainPart) => [...loaded].some((module) => isBrain(module, part.library, released));
	const add = (node: ts.Node, found: string, part: BrainPart) =>
		findings.push({ start: node.getStart(source), found, text: renameStep(part), edits: [] });
	const visit = (node: ts.Node): void => {
		for (const part of parts) {
			const old = `Brn${part.from}`;
			if (ts.isExportSpecifier(node) && (node.propertyName ?? node.name).text === old) {
				const module = moduleOf(node.parent.parent.moduleSpecifier);
				if (isBrain(module, part.library, released)) add(node, `${old} in a re-export`, part);
			}
			if (!isLoaded(part)) continue;
			const isAccess = ts.isPropertyAccessExpression(node) && node.name.text === old;
			const isName = ts.isQualifiedName(node) && node.right.text === old;
			const isBinding = ts.isBindingElement(node) && (node.propertyName ?? node.name).getText(source) === old;
			if (isAccess || isName || isBinding) add(node, node.getText(source), part);
		}
		ts.forEachChild(node, visit);
	};
	visit(source);
	return findings;
}

function renameStep(part: BrainPart): string {
	return part.portal === null
		? `has a new name in 2.0. Fix: \`replace Brn${part.from} with Brn${part.to}\``
		: `is two parts in 2.0. Fix: \`use Brn${part.portal} for the template and Brn${part.to} for the element inside it\``;
}

const helmStep = (part: BrainPart) =>
	`is the template of a helm content, which takes *hlm${part.portal} in 2.0. ` +
	`Fix: \`write *hlm${part.portal} in the template, import Hlm${part.name}Imports, and remove Brn${part.from}\``;

function stepFor(part: BrainPart, kind: UseKind): string {
	if (kind === 'host-list' || kind === 'host-object') {
		return (
			`is two parts in 2.0: Brn${part.portal} on the template and Brn${part.to} on the element inside it. ` +
			`The portal alone shows an element that is no popup, without an error. ` +
			`Fix: \`use Brn${part.portal} as the host directive, with brn${part.portal}Context for context, and write ` +
			`brn${part.to} and its class on each element that has your directive\``
		);
	}
	return renameStep(part);
}

/** Selectors of 1.x parts in strings and style sheets, where a template or a class is not involved. */
export function findBrainSelectors(
	text: string,
	parts: readonly BrainPart[],
	isTypescript: boolean,
): BrainPartFinding[] {
	if (!isTypescript) return selectorsIn(text, 0, parts);
	const source = parse(text);
	const findings: BrainPartFinding[] = [];
	const visit = (node: ts.Node): void => {
		if (ts.isStringLiteralLike(node) && !node.text.includes('<')) {
			findings.push(...selectorsIn(node.getText(source), node.getStart(source), parts));
		}
		ts.forEachChild(node, visit);
	};
	visit(source);
	return findings;
}

function selectorsIn(text: string, offset: number, parts: readonly BrainPart[]): BrainPartFinding[] {
	return parts.flatMap((part) => {
		const element = `brn-${part.library}-content`;
		const hasElement = part.portal === null && part.library !== 'tabs' && !part.from.endsWith('Lazy');
		const attribute = `\\[brn${part.from}(?=[\\]=~|^$*\\s])`;
		const pattern = hasElement ? `${attribute}|(?<![-\\w])${element}(?![-\\w])` : attribute;
		return [...text.matchAll(new RegExp(pattern, 'gi'))].map(({ 0: found, index }) => ({
			start: offset + index,
			found: found.startsWith('[') ? `${found}]` : found,
			text:
				`selects a 1.x part, which has another name in 2.0. ` +
				`Fix: \`write ${found.startsWith('[') ? `[brn${part.to}]` : element.replace('content', 'panel')} in the selector\``,
			edits: [],
		}));
	});
}
