import ts from 'typescript';
import { helmImport } from '../../../utils/import-alias';
import { type BrainPart, type BrainPartFinding, type Edit, rewritten } from './brain-parts';

/** How a template of the component uses the 1.x content of one library. */
export interface TemplateUse {
	/** The content sits on an element of its own, or on one with other directives. */
	brain: boolean;
	/** The content sits on the helm content. */
	helm: boolean;
	/** The libraries with a portal of their own in 2.0 whose content it sits on. */
	own: readonly string[];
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

/** One component of a file: its template is judged with its own imports, not with those of its neighbours. */
export interface ComponentScope {
	start: number;
	end: number;
	imports: ts.Expression | null;
	/** The name of its template file, or null when the template is inline. */
	templateName: string | null;
}

function componentsOf(source: ts.SourceFile): ComponentScope[] {
	const found: ComponentScope[] = [];
	const visit = (node: ts.Node): void => {
		if (
			ts.isDecorator(node) &&
			ts.isCallExpression(node.expression) &&
			node.expression.expression.getText(source) === 'Component'
		) {
			const [metadata] = node.expression.arguments;
			if (metadata !== undefined && ts.isObjectLiteralExpression(metadata)) {
				const valueOf = (name: string) =>
					metadata.properties.filter(ts.isPropertyAssignment).find((property) => property.name.getText(source) === name)
						?.initializer;
				const url = valueOf('templateUrl');
				found.push({
					start: metadata.getStart(source),
					end: metadata.getEnd(),
					imports: valueOf('imports') ?? null,
					templateName: url !== undefined && ts.isStringLiteralLike(url) ? (url.text.split('/').pop() ?? null) : null,
				});
			}
		}
		ts.forEachChild(node, visit);
	};
	visit(source);
	return found;
}

/** The names in a list of parts, with those of the constants of the file it contains. */
function namesIn(source: ts.SourceFile, list: ts.Expression, seen: ReadonlySet<string> = new Set()): Set<string> {
	const names = new Set<string>();
	const visit = (node: ts.Node): void => {
		if (!ts.isIdentifier(node)) return ts.forEachChild(node, visit);
		names.add(node.text);
		if (seen.has(node.text)) return;
		const constant = source.statements
			.filter(ts.isVariableStatement)
			.flatMap(({ declarationList }) => [...declarationList.declarations])
			.find(({ name }) => name.getText(source) === node.text)?.initializer;
		if (constant === undefined) return;
		for (const name of namesIn(source, constant, new Set([...seen, node.text]))) names.add(name);
	};
	visit(list);
	return names;
}

const helmPortalNames = (part: BrainPart) => [`Hlm${part.name}Imports`, `Hlm${part.portal}`];
const hasAny = (names: ReadonlySet<string>, wanted: readonly string[]) => wanted.some((name) => names.has(name));

/** Where a template is: at an offset of the TypeScript file, or in a template file of this name. */
export type TemplatePlace = number | string;

const ownerOf = (components: readonly ComponentScope[], place: TemplatePlace) =>
	components.find(({ start, end, templateName }) =>
		typeof place === 'string' ? templateName === place : start <= place && place < end,
	);

/** Who moves the helm content of a template, by what its own component imports. */
export function helmMoveOf(file: string, part: BrainPart, released: boolean, place: TemplatePlace): HelmMove {
	if (!released) return 'elsewhere';
	const source = parse(file);
	const brain = [`Brn${part.from}`, `Brn${part.name}Imports`].flatMap((name) =>
		brainImports(source, name, part.library, released),
	);
	if (brain.some(({ uses }) => uses.length === 0 || !uses.every(isList))) return 'report';
	const imports = ownerOf(componentsOf(source), place)?.imports;
	if (imports === undefined || imports === null) return 'report';
	const names = namesIn(source, imports);
	return hasAny(names, [...helmPortalNames(part), ...brain.map(({ local }) => local)]) ? 'move' : 'report';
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
	/** How the templates of one component use a part, or those of the whole file without a component. */
	templateUse: (part: BrainPart, component: ComponentScope | null) => TemplateUse;
}

/** The 1.x names of brain content classes in a TypeScript file. */
export function findBrainSymbols(
	text: string,
	parts: readonly BrainPart[],
	context: SymbolContext,
): BrainPartFinding[] {
	const source = parse(text);
	const components = componentsOf(source);
	const entries = new Map<ts.Node, string>();
	const extra: Edit[] = [];
	const reported: BrainPartFinding[] = [];
	const written: BrainPartFinding[] = [];
	const statements = new Map<ts.ImportDeclaration, string[]>();
	const report = (node: ts.Node, found: string, step: BrainPartStep) =>
		reported.push({ start: node.getStart(source), found, ...step, edits: [] });

	for (const part of parts) {
		const old = `Brn${part.from}`;
		const renamed = `Brn${part.to}`;
		const bundle = `Brn${part.name}Imports`;
		const helmName = `Hlm${part.name}Imports`;
		const portal = part.portal === null ? [] : [`Brn${part.portal}`];
		const contents = brainImports(source, old, part.library, context.released);
		const bundles = brainImports(source, bundle, part.library, context.released);
		const { helm: isHelmUsed, brain: isBrainUsed, own: others } = context.templateUse(part, null);
		const canMove =
			context.released && [...contents, ...bundles].every(({ uses }) => uses.length > 0 && uses.every(isList));
		const contentNodes = new Set(contents.flatMap(({ uses }) => uses.map(({ node }) => node.parent)));

		/** What one list needs: a component by its own template, a shared list by every template of the file. */
		const needsOf = (list: ts.Node) => {
			const owner = components.find(({ imports }) => imports !== null && imports === list) ?? null;
			const use = context.templateUse(part, owner);
			const names = ts.isArrayLiteralExpression(list) ? namesIn(source, list) : new Set<string>();
			return {
				keepsBrain: owner === null || use.brain || !use.helm,
				keepsBundle: owner === null || use.brain || use.otherParts || !use.helm,
				helm: canMove && use.helm && !hasAny(names, helmPortalNames(part)) ? [helmName] : [],
			};
		};
		const addHelm = ({ statement }: BrainImport) => {
			if (importsName(source, helmName)) return;
			const line = `import { ${helmName} } from '${helmImport(context.importAlias, part.library)}';`;
			const added = statements.get(statement) ?? [];
			const isAdded = [...statements.values()].some((each) => each.includes(line));
			if (!isAdded) statements.set(statement, [...added, line]);
		};
		const specifierOf = ({ element }: BrainImport, names: readonly string[]) =>
			names.map((name) => `${element.isTypeOnly ? 'type ' : ''}${name}`).join(', ');

		for (const found of contents) {
			if (others.length > 0 && !isHelmUsed && !isBrainUsed) {
				report(found.element, old, ownPortalStep(old, others));
				continue;
			}
			if (isHelmUsed && !canMove) {
				if (context.released) report(found.element, old, helmStep(part));
				continue;
			}
			const isAliased = found.element.propertyName !== undefined;
			const own = isAliased ? found.local : renamed;
			const unsure = found.uses.filter(({ kind }) =>
				part.portal === null ? kind === 'export' || kind === 'declaration' : kind !== 'list',
			);
			if (unsure.some(({ kind }) => kind === 'declaration')) {
				report(found.element, old, ownNameStep(part));
				continue;
			}
			for (const { node, kind } of unsure) report(node, `${old} ${PLACES[kind]}`, stepFor(part, kind));
			const safe = found.uses.filter((each) => !unsure.includes(each));
			const isKept = unsure.length > 0;
			if (isKept && (safe.length === 0 || isAliased)) continue;

			const lists = safe.filter(isList).map(({ node }) => {
				const needs = needsOf(node.parent);
				const listed = [...(needs.keepsBrain ? [own, ...portal] : []), ...needs.helm];
				entries.set(node, listed.join(', '));
				if (needs.helm.length > 0) addHelm(found);
				return { listed, keepsBrain: needs.keepsBrain };
			});
			for (const { node, kind } of safe) {
				if (kind === 'shorthand') extra.push(replaceNode(source, node, `${node.text}: ${own}`));
				else if (kind !== 'list' && own !== node.text) extra.push(replaceNode(source, node, own));
			}
			const isBrainLeft = lists.length < safe.length || safe.length === 0 || lists.some(({ keepsBrain }) => keepsBrain);
			const brainNames = isBrainLeft ? [isAliased ? `${renamed} as ${own}` : renamed, ...portal] : [];
			const added = brainNames.filter((name) => !found.imported.has(name));
			entries.set(found.element, specifierOf(found, [...(isKept ? [old] : []), ...added]));
			const names = [
				...new Set([...(isBrainLeft ? [renamed, ...portal] : []), ...lists.flatMap(({ listed }) => listed)]),
			];
			const to = names.filter((name) => name !== found.local || !isAliased).join(' with ');
			written.push(
				rewritten(found.element.getStart(source), old, to === '' ? 'part of the helm imports you have' : to, []),
			);
		}

		for (const found of canMove ? bundles : []) {
			const changed = found.uses.map(({ node }) => {
				const needs = needsOf(node.parent);
				const helm = contentNodes.has(node.parent) ? [] : needs.helm;
				const listed = [...(needs.keepsBundle ? [found.local] : []), ...helm];
				if (listed.length === 1 && needs.keepsBundle) return { isKept: true, isChanged: false };
				entries.set(node, listed.join(', '));
				if (helm.length > 0) addHelm(found);
				return { isKept: needs.keepsBundle, isChanged: true };
			});
			if (!changed.some(({ isChanged }) => isChanged)) continue;
			if (!changed.some(({ isKept }) => isKept)) entries.set(found.element, '');
			written.push(rewritten(found.element.getStart(source), bundle, `the helm imports where the content is helm`, []));
		}
		if (part.library === 'tabs') {
			for (const edit of hostInputs(source, part, context.released)) {
				extra.push(edit);
				written.push(rewritten(edit.start, source.text.slice(edit.start, edit.end), edit.text, []));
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

const importsName = (source: ts.SourceFile, name: string) =>
	source.statements.some((statement) => {
		const bindings = ts.isImportDeclaration(statement) ? statement.importClause?.namedBindings : undefined;
		return (
			bindings !== undefined &&
			ts.isNamedImports(bindings) &&
			bindings.elements.some((element) => element.name.text === name)
		);
	});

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
		findings.push({ start: node.getStart(source), found, ...renameStep(part), edits: [] });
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

type BrainPartStep = Pick<BrainPartFinding, 'what' | 'why' | 'step'>;

const twoParts = (part: BrainPart) =>
	`Brn${part.portal} is the template in 2.0, and Brn${part.to} is the element inside it`;

const renameStep = (part: BrainPart): BrainPartStep =>
	part.portal === null
		? {
				what: 'has another name in 2.0',
				why: 'Brain names its parts as Base UI does in 2.0',
				step: `replace it with Brn${part.to}`,
			}
		: {
				what: 'is two parts in 2.0',
				why: twoParts(part),
				step: `replace it with Brn${part.portal} or Brn${part.to}, whichever part the code is about`,
			};

const ownNameStep = (part: BrainPart): BrainPartStep => ({
	...renameStep(part),
	what: 'is also a name of your own in this file',
});

const helmStep = (part: BrainPart): BrainPartStep => ({
	what: 'is the template of a helm content',
	why: `A helm content takes *hlm${part.portal} in 2.0`,
	step: `write *hlm${part.portal} in the template, and import Hlm${part.name}Imports in place of Brn${part.from}`,
});

const ownPortalStep = (old: string, names: readonly string[]): BrainPartStep => ({
	what: `is the template of ${names.map((name) => `brn${name}Content`).join(' and ')}`,
	why: 'That content has a portal and a popup of its own in 2.0',
	step: `write ${names.map((name) => `*brn${name}Portal and brn${name}Popup`).join(', and ')} in the template, and import their classes in place of ${old}`,
});

/** The portal of a family takes its context through a nested host directive, so only the popover portal offers it. */
export const hostPortalCode = (part: BrainPart) => ({
	plain: `hostDirectives: [Brn${part.portal}]`,
	withContext: `hostDirectives: [{ directive: BrnPopoverPortal, inputs: ['brnPopoverPortalContext: myContext'] }]`,
});

function stepFor(part: BrainPart, kind: UseKind): BrainPartStep {
	if (kind !== 'host-list' && kind !== 'host-object') return renameStep(part);
	const { plain, withContext } = hostPortalCode(part);
	return {
		what: 'is two parts in 2.0',
		why: `${twoParts(part)}, and the portal alone shows an element that is no popup, without an error`,
		step:
			`write ${plain}, or ${withContext} with BrnPopoverPortal from brain/popover when you pass a context, and put brn${part.to} on each ` +
			`element that has your directive, but not on a helm content, which has it already`,
	};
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
			what: 'selects a 1.x part',
			why: 'The part has another name in 2.0, so the selector finds nothing',
			step: `write ${found.startsWith('[') ? `[brn${part.to}]` : element.replace('content', 'panel')} in the selector`,
			edits: [],
		}));
	});
}
