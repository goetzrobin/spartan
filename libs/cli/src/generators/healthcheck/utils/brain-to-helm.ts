import type { Tree } from '@nx/devkit';
import { basename, dirname, join } from 'node:path/posix';
import { mayBeOn2, templateFilesOf } from './code-of-1x';
import { type DecoratedClass, decoratedClasses, hasTemplateFile } from './component-parts';
import { closeTagStart, type Edit } from './overlay-migration';
import { scanTemplateTags, type TemplateTag } from './template-tags';
import { visitUserFiles } from './user-files';

/** A brain part that early 1.x styled with an `hlm` attribute beside it, and that has a helm part of its own since. */
export interface BrainToHelm {
	/** The entry point of the library, for example `toggle-group`. */
	library: string;
	/** The brain classes the helm part takes the place of. */
	classes: readonly string[];
	/** The helm classes, one of which the component needs before its template can use the helm part. */
	helm: readonly string[];
	/** Helm classes that are enough to take the brain classes out of the imports, but not to use the helm part. */
	helmItems: readonly string[];
	/** Any use of the brain part in a template. */
	uses: RegExp;
	/** The edits that make the element the helm part, without its `hlm` attribute. */
	convert(tag: TemplateTag): Edit[] | null;
	/** Files that hold the helm part itself. */
	isHelm(file: string): boolean;
}

interface DecoratedSource {
	file: string;
	declared: DecoratedClass;
}

export interface BrainToHelmResult {
	/** The files the fix changes, with what they become. */
	changed: Map<string, string>;
	/** The files with an element that has `hlm`, where nothing says that the helm part is there. */
	unclear: string[];
}

const named = (names: readonly string[]) => new RegExp(`\\b(?:${names.join('|')})\\b`);
const hlmOf = (tag: TemplateTag) => tag.attributes.find(({ raw, value }) => raw === 'hlm' && value === null);

function edited(text: string, edits: Edit[]): string {
	return [...edits]
		.sort((a, b) => b.start - a.start)
		.reduce((result, { start, end, text: to }) => result.slice(0, start) + to + result.slice(end), text);
}

interface PartElement {
	start: number;
	/** What makes it the helm part, or null when the element has something the helm part does not take. */
	edits: Edit[] | null;
}

/** Every element of the part with `hlm`. An element of its own name is renamed with its closing tag. */
function elementsWithHlm(text: string, { convert, uses }: BrainToHelm): PartElement[] {
	return scanTemplateTags(text).flatMap((tag): PartElement[] => {
		const hlm = hlmOf(tag);
		if (hlm === undefined) return [];
		const edits = convert(tag);
		if (edits === null) {
			const written = `<${tag.name} ${tag.attributes.map(({ raw }) => raw).join(' ')}>`;
			return uses.test(written) ? [{ start: tag.start, edits: null }] : [];
		}
		let start = hlm.start;
		while (/\s/.test(text[start - 1])) start--;
		const name = edits.find((edit) => edit.start === tag.start + 1);
		const closing = name === undefined ? -1 : closeTagStart(text, tag);
		const close =
			closing === -1 || name === undefined
				? []
				: [{ start: closing + 2, end: closing + 2 + tag.name.length, text: name.text }];
		return [{ start: tag.start, edits: [...edits, { start, end: hlm.end, text: '' }, ...close] }];
	});
}

/** Takes the brain classes out of the imports of a component or module, and out of the file when nothing else uses them. */
function withoutClasses(text: string, { library, classes }: BrainToHelm): string {
	const statement = new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*['"]@spartan-ng/brain/${library}['"];?\\n?`);
	const isPlain = (name: string) => classes.includes(name.trim());
	const imported = (statement.exec(text)?.[1] ?? '')
		.split(',')
		.filter(isPlain)
		.map((name) => name.trim());
	if (imported.length === 0) return text;
	const uses = new RegExp(`${named(imported).source},?\\s?`, 'g');
	const updated = text.replace(
		/(\b(?:imports|exports)\s*:\s*\[)([^\]]*)/g,
		(_, start: string, entries: string) => start + entries.replace(uses, ''),
	);
	if (named(imported).test(updated.replace(statement, ''))) return updated;
	return updated.replace(statement, (written: string, names: string) => {
		const others = names.split(',').filter((name) => name.trim() !== '' && !isPlain(name));
		return others.length === 0 ? '' : written.replace(names, `${others.join(',')} `);
	});
}

/**
 * Finds the brain parts that a component styles with `hlm`, and what its files become with the helm part. An element
 * is converted only when the component of its template imports the helm class, or the module that declares the
 * component does. The brain class goes only from a file that has the helm class, and only when no template of it uses
 * the brain part any more. On 2.0, where the same names are valid brain code, only the files of a converted template
 * change.
 */
export function migrateBrainToHelm(tree: Tree, part: BrainToHelm): BrainToHelmResult {
	const sources = new Map<string, string>();
	visitUserFiles(tree, (file) => {
		if ((!file.endsWith('.ts') && !file.endsWith('.html')) || part.isHelm(file)) return;
		const contents = tree.read(file, 'utf-8');
		if (contents) sources.set(file, contents);
	});
	const helm = named(part.helm);
	const anyHelm = named([...part.helm, ...part.helmItems]);
	const withHlm = new Map(
		[...sources]
			.filter(([, text]) => part.uses.test(text))
			.map(([file, text]) => [file, elementsWithHlm(text, part)] as const)
			.filter(([, elements]) => elements.length > 0),
	);
	/** Only a file that can own a template with such an element is parsed: itself, one that names it, or a module. */
	const templates = [...withHlm.keys()].filter((file) => file.endsWith('.html')).map((file) => basename(file));
	const isOwner = (file: string, text: string) =>
		withHlm.has(file) || text.includes('@NgModule') || templates.some((name) => text.includes(name));
	const classes = [...sources].flatMap(([file, text]) =>
		withHlm.size > 0 && file.endsWith('.ts') && /@(?:Component|NgModule)\b/.test(text) && isOwner(file, text)
			? decoratedClasses(text).map((declared) => ({ file, declared }))
			: [],
	);
	const modules = classes.filter(({ declared }) => declared.decorator === 'NgModule');
	/** Whether the module declares this class, and not one with the same name in another file. */
	const declares = (module: DecoratedSource, component: DecoratedSource) => {
		const { name } = component.declared;
		if (!named([name || '-']).test(module.declared.declarations)) return false;
		if (module.file === component.file) return true;
		const imported = new RegExp(`import\\s*\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from\\s*['"](\\.[^'"]*)['"]`);
		const from = imported.exec(sources.get(module.file) ?? '')?.[1];
		const isOnly = classes.filter(({ declared }) => declared.name === name).length === 1;
		return from === undefined ? isOnly : `${join(dirname(module.file), from)}.ts` === component.file || isOnly;
	};
	const hasHelm = (component: DecoratedSource) =>
		component.declared.imports === null
			? modules.some((module) => declares(module, component) && helm.test(module.declared.imports ?? ''))
			: helm.test(component.declared.imports);
	/** The components whose template holds the offset of a file. */
	const ownersOf = (file: string, offset: number) =>
		classes.filter(({ file: from, declared }) =>
			file.endsWith('.ts')
				? from === file &&
					declared.template !== null &&
					declared.template.start <= offset &&
					offset < declared.template.end
				: hasTemplateFile(from, declared, file),
		);

	const after = new Map<string, string>();
	const unclear: string[] = [];
	for (const [file, elements] of withHlm) {
		const edits: Edit[] = [];
		for (const element of elements) {
			const owners = ownersOf(file, element.start);
			if (element.edits !== null && owners.length > 0 && owners.every(hasHelm)) edits.push(...element.edits);
			else if (!unclear.includes(file)) unclear.push(file);
		}
		if (edits.length > 0) after.set(file, edited(sources.get(file) ?? '', edits));
	}
	const now = (file: string) => after.get(file) ?? sources.get(file) ?? '';
	// as text: a template can also be a constant, or an argument in a story or a test
	const isUsed = (files: Iterable<string>) => [...files].some((file) => part.uses.test(now(file)));

	for (const [file, text] of sources) {
		if (!file.endsWith('.ts') || !anyHelm.test(text) || !named(part.classes).test(text)) continue;
		const own = [file, ...templateFilesOf(tree, file, text)];
		if (mayBeOn2(tree) && !own.some((path) => after.has(path))) continue;
		// a module, or an array that components share, has its templates in other files
		const isComponent = text.includes('@Component') && !text.includes('@NgModule');
		if (isUsed(isComponent ? own : sources.keys())) continue;
		const updated = withoutClasses(now(file), part);
		if (updated !== text) after.set(file, updated);
	}
	return { changed: after, unclear };
}
