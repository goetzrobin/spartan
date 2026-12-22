import type { Tree } from '@nx/devkit';
import ts from 'typescript';
import { templateFilesOf } from './code-of-1x';
import { decoratedClasses, hasTemplateFile } from './component-parts';
import { visitUserFiles } from './user-files';

/** What a fix from brain to helm can change, and what it cannot. */
export interface BrainParts {
	/** A brain part in a template that has no helm part in its place. */
	kept: RegExp;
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

/** The array a name stands in, on its own or spread, or null when the code uses it in any other way. */
function arrayAround(name: ts.Identifier): ts.ArrayLiteralExpression | null {
	const item = ts.isSpreadElement(name.parent) ? name.parent : name;
	return ts.isArrayLiteralExpression(item.parent) ? item.parent : null;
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
function arraysOf(text: string, { library, classes, roots }: BrainParts): ts.ArrayLiteralExpression[] | null {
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
	walk(ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest, true));
	return isPlain && arrays.size === rooted.size ? [...arrays] : null;
}

/** Whether the components of a file list the parts themselves, and every template text in the file is theirs. */
function isSelfContained(text: string, arrays: ts.ArrayLiteralExpression[], parts: BrainParts): boolean {
	if (!arrays.every(isListedByComponent)) return false;
	const count = (part: string) => part.match(parts.changed)?.length ?? 0;
	const listed = new RegExp(`\\b(?:${parts.classes.join('|')})\\b`);
	const classes = decoratedClasses(text);
	if (classes.length === 0) return false;
	let inTemplates = 0;
	for (const { imports, template, templateUrl } of classes) {
		if (template === null && templateUrl === null) continue;
		const inline = template === null ? '' : text.slice(template.start, template.end);
		// a constant can stand in another file, or be used by another one
		if (template !== null && !/^['"`]/.test(inline)) return false;
		inTemplates += count(inline);
		const hasPart = listed.test(imports ?? '') || parts.helm.test(imports ?? '');
		if (!hasPart && (templateUrl !== null || count(inline) > 0)) return false;
	}
	return inTemplates === count(text);
}

/**
 * Tells whether a fix has to leave a file to a person. The answers are about the workspace as it is now, also after the
 * fix has changed some of its files, because an import and the templates it serves have to change together.
 *
 * A file that uses a part without a helm part in its place is left, and so is one that names the brain library in a way
 * the fix cannot replace. A file of components that list the parts themselves changes on its own. For everything else
 * nobody can tell which templates it serves: a module, an array that components share, a barrel, a story, and a
 * component that gets the parts from one of them. Those files change only when no file at all has to be left.
 */
export function brainPartsServed(tree: Tree, parts: BrainParts): (file: string) => boolean {
	const texts = new Map<string, string>();
	visitUserFiles(tree, (file) => {
		if ((!file.endsWith('.ts') && !file.endsWith('.html')) || parts.isHelm(file)) return;
		texts.set(file, tree.read(file, 'utf-8') ?? '');
	});

	const left = new Set<string>();
	const alone = new Set<string>();
	const templates = new Map<string, string[]>();
	for (const [file, text] of texts) {
		if (parts.kept.test(text)) left.add(file);
		if (!file.endsWith('.ts')) continue;
		const named = templateFilesOf(tree, file, text);
		if (named.length > 0) templates.set(file, named);
		if (!text.includes(parts.library) && !(text.includes('@Component') && parts.helm.test(text))) continue;
		const arrays = arraysOf(text, parts);
		if (arrays === null) left.add(file);
		else if (isSelfContained(text, arrays, parts)) alone.add(file);
	}
	// a template that a component names itself changes with it
	for (const [file, named] of templates) {
		if (!alone.has(file)) continue;
		const components = decoratedClasses(texts.get(file) ?? '');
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
