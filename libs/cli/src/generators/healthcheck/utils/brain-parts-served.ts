import type { Tree } from '@nx/devkit';
import { dirname, join } from 'node:path/posix';
import ts from 'typescript';
import { templateFilesOf } from './code-of-1x';
import { type DecoratedClass, decoratedClasses, hasTemplateFile } from './component-parts';
import { visitUserFiles } from './user-files';

/** What a fix from brain to helm can change, and what it cannot. */
export interface BrainParts {
	/** A brain part in a template that has no helm part in its place. */
	kept: RegExp;
	/** Whether the text of a file has another part that the fix cannot change. */
	isUnreadable?(file: string, text: string): boolean;
	/** What the fix changes in a template. It is global, to be counted. */
	changed: RegExp;
	/** The entry point of the brain library. */
	library: string;
	/** The classes the fix replaces, and the ones among them that the helm import stands for. */
	classes: readonly string[];
	roots: readonly string[];
	/** The helm classes that make the changed template work. */
	helm: RegExp;
	/** Files of the helm library itself, which is built on the brain parts. */
	isHelm(file: string): boolean;
}

/**
 * The array a name stands in, on its own or spread, where the array ends up in `imports` or `exports`: it is one of
 * them, or a constant without a type. Null when the code uses the name in any other way.
 */
function arrayAround(name: ts.Identifier): ts.ArrayLiteralExpression | null {
	const item = ts.isSpreadElement(name.parent) ? name.parent : name;
	if (!ts.isArrayLiteralExpression(item.parent)) return null;
	const array = item.parent;
	const isConst = ts.isAsExpression(array.parent) && array.parent.type.getText() === 'const';
	const owner = isConst ? array.parent.parent : array.parent;
	const isImported = ts.isPropertyAssignment(owner) && ['imports', 'exports'].includes(owner.name.getText());
	// a constant can also be the host directives of a class, which take no array of helm
	const isShared =
		ts.isVariableDeclaration(owner) &&
		owner.type === undefined &&
		!/\bhostDirectives\b/.test(name.getSourceFile().text);
	return isImported || isShared ? array : null;
}

function isListedByComponent(array: ts.ArrayLiteralExpression): boolean {
	const property = array.parent;
	if (!ts.isPropertyAssignment(property) || property.name.getText() !== 'imports') return false;
	const call = property.parent.parent;
	return ts.isCallExpression(call) && call.expression.getText() === 'Component' && ts.isDecorator(call.parent);
}

/**
 * The arrays that list the classes of the library, or null when the file names the library or a class in a way the fix
 * cannot replace: an alias, a type, a query, a re-export, or a part without its root.
 */
function arraysOf(source: ts.SourceFile, { library, classes, roots }: BrainParts): ts.ArrayLiteralExpression[] | null {
	const arrays = new Set<ts.ArrayLiteralExpression>();
	const rooted = new Set<ts.ArrayLiteralExpression>();
	let isPlain = true;
	const walk = (node: ts.Node): void => {
		if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
			if (node.moduleSpecifier.text !== library) return;
			const names = node.importClause?.namedBindings;
			const isNamed = names !== undefined && ts.isNamedImports(names) && node.importClause?.name === undefined;
			isPlain &&=
				isNamed &&
				!node.importClause?.isTypeOnly &&
				names.elements.every((element) => !element.isTypeOnly && classes.includes(element.name.text));
			return;
		}
		if (ts.isStringLiteralLike(node) && node.text === library) isPlain = false;
		if (ts.isIdentifier(node) && classes.includes(node.text)) {
			const array = arrayAround(node);
			if (array === null) isPlain = false;
			else {
				arrays.add(array);
				if (roots.includes(node.text)) rooted.add(array);
			}
		}
		ts.forEachChild(node, walk);
	};
	walk(source);
	return isPlain && arrays.size === rooted.size ? [...arrays] : null;
}

/**
 * Tells whether a fix has to leave a file to a person. It looks at the workspace once, at the first question, so a fix
 * has to ask before its first change: an import and the templates it serves have to change together.
 *
 * A file that uses a part without a helm part in its place is left, and so is one that names the brain library in a way
 * the fix cannot replace. A file of components that list the parts themselves changes on its own. For everything else
 * nobody can tell which templates it serves: a module, an array that components share, a barrel, a story, and a
 * component that gets the parts from one of them. Those files change only when no file at all has to be left.
 */
export function brainPartsServed(tree: Tree, parts: BrainParts): (file: string) => boolean {
	let answer: ((file: string) => boolean) | undefined;
	return (file) => (answer ??= lookAt(tree, parts))(file);
}

function lookAt(tree: Tree, parts: BrainParts): (file: string) => boolean {
	const texts = new Map<string, string>();
	visitUserFiles(tree, (file) => {
		if ((!file.endsWith('.ts') && !file.endsWith('.html')) || parts.isHelm(file)) return;
		texts.set(file, tree.read(file, 'utf-8') ?? '');
	});
	const count = (text: string) => text.match(parts.changed)?.length ?? 0;
	const listed = new RegExp(`\\b(?:${parts.classes.join('|')})\\b`);
	const lists = ({ imports }: DecoratedClass) => listed.test(imports ?? '') || parts.helm.test(imports ?? '');

	/** Whether the components of a file list the parts themselves, and every template text in the file is theirs. */
	const isSelfContained = (file: string, text: string, components: DecoratedClass[]) => {
		let inTemplates = 0;
		for (const component of components) {
			const { template, templateUrl, hasOpaqueTemplate } = component;
			const inline = template === null ? 0 : count(text.slice(template.start, template.end));
			const url = templateUrl === null ? '' : texts.get(join(dirname(file), templateUrl));
			if (hasOpaqueTemplate || url === undefined) return false;
			if (inline + count(url) > 0 && !lists(component)) return false;
			inTemplates += inline;
		}
		return components.length > 0 && inTemplates === count(text);
	};

	const left = new Set<string>();
	// a string in a test is often a piece of a template, and that says nothing about the other files
	const isTest = (file: string) => /\.(?:spec|test|cy|e2e|e2e-spec)\.ts$/.test(file);
	const alone = new Set<string>();
	const templates = new Map<string, string[]>();
	for (const [file, text] of texts) {
		if (parts.kept.test(text)) left.add(file);
		else if (!isTest(file) && parts.isUnreadable?.(file, text)) left.add(file);
		if (!file.endsWith('.ts')) continue;
		const named = templateFilesOf(tree, file, text);
		if (named.length > 0) templates.set(file, named);
		if (!text.includes(parts.library) && !(text.includes('@Component') && parts.helm.test(text))) continue;
		const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
		const arrays = arraysOf(source, parts);
		if (arrays === null) {
			left.add(file);
			continue;
		}
		const components = decoratedClasses(text, source);
		if (!arrays.every(isListedByComponent) || !isSelfContained(file, text, components)) continue;
		alone.add(file);
		// a template that a component names itself changes with it
		for (const template of named) {
			if (components.some((component) => hasTemplateFile(file, component, template))) alone.add(template);
		}
	}
	if (left.size > 0) for (const file of texts.keys()) if (!alone.has(file)) left.add(file);
	for (let size = -1; size !== left.size;) {
		size = left.size;
		for (const [file, named] of templates) {
			const together = [file, ...named];
			if (together.some((each) => left.has(each))) together.forEach((each) => left.add(each));
		}
	}
	return (file) => left.has(file) || !texts.has(file);
}
