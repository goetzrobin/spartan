import type { Tree } from '@nx/devkit';
import { mayBeOn2, templateFilesOf } from './code-of-1x';
import { type DecoratedClass, decoratedClasses, hasTemplateFile } from './component-parts';
import { closeTagStart, type Edit } from './overlay-migration';
import { scanTemplateTags, type TemplateTag } from './template-tags';
import { templateTextsOf } from './template-text';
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
		/(\bimports\s*:\s*\[)([^\]]*)/g,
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
	const classes = [...sources].flatMap(([file, text]) =>
		file.endsWith('.ts') && /@(?:Component|NgModule)\b/.test(text)
			? decoratedClasses(text).map((declared) => ({ file, declared }))
			: [],
	);
	const modules = classes.filter(({ declared }) => declared.decorator === 'NgModule');
	const hasHelm = ({ name, imports }: DecoratedClass) =>
		imports === null
			? modules.some(
					({ declared }) => named([name || '-']).test(declared.declarations) && helm.test(declared.imports ?? ''),
				)
			: helm.test(imports);
	/** The components whose template holds the offset of a file. */
	const ownersOf = (file: string, offset: number) =>
		classes
			.filter(({ file: from, declared }) =>
				file.endsWith('.ts')
					? from === file &&
						declared.template !== null &&
						declared.template.start <= offset &&
						offset < declared.template.end
					: hasTemplateFile(from, declared, file),
			)
			.map(({ declared }) => declared);

	const after = new Map<string, string>();
	const unclear: string[] = [];
	for (const [file, text] of sources) {
		if (!part.uses.test(text)) continue;
		const edits: Edit[] = [];
		for (const element of elementsWithHlm(text, part)) {
			const owners = ownersOf(file, element.start);
			if (element.edits !== null && owners.length > 0 && owners.every(hasHelm)) edits.push(...element.edits);
			else if (!unclear.includes(file)) unclear.push(file);
		}
		if (edits.length > 0) after.set(file, edited(text, edits));
	}
	const now = (file: string) => after.get(file) ?? sources.get(file) ?? '';
	const isUsed = (files: Iterable<string>) =>
		[...files].some((file) => templateTextsOf(file, now(file)).some((template) => part.uses.test(template)));

	for (const [file, text] of sources) {
		if (!file.endsWith('.ts') || !anyHelm.test(text) || !named(part.classes).test(text)) continue;
		const own = [file, ...templateFilesOf(tree, file, text)];
		if (mayBeOn2(tree) && !own.some((path) => after.has(path))) continue;
		// a module, or an array that components share, has its templates in other files
		const isComponent = classes.some(({ file: from, declared }) => from === file && declared.decorator === 'Component');
		if (isUsed(isComponent ? own : sources.keys())) continue;
		const updated = withoutClasses(now(file), part);
		if (updated !== text) after.set(file, updated);
	}
	return { changed: after, unclear: unclear.filter((file) => !after.has(file)) };
}
