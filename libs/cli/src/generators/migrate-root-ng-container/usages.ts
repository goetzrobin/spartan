import type { Tree } from '@nx/devkit';
import * as semver from 'semver';
import { visitFiles } from '../../utils/visit-files';
import { lineOf, scanTemplateTags, type TemplateAttribute } from '../healthcheck/utils/template-tags';
import type { RootDeclaration, RootPart } from './declarations';

export interface RootEdit {
	start: number;
	end: number;
	text: string;
}

export interface RootUsage {
	path: string;
	line: number;
	tag: string;
	/** Null when the usage can move onto an ng-container. */
	reason: string | null;
	/** The edits that move the root onto an ng-container; empty when it stays an element. */
	edits: RootEdit[];
	/** Edits made whether or not the root moves: bare refs get the export name, empty overlays go. */
	rewrites: RootEdit[];
}

interface Region {
	start: number;
	end: number;
}

interface Element {
	open: number;
	openEnd: number;
	close: number;
	closeEnd: number;
	selfClosing: boolean;
	attributes: TemplateAttribute[];
}

const STYLE_FILE = /\.(css|scss|sass|less)$/;
const VOID = new Set([
	'area',
	'base',
	'br',
	'col',
	'embed',
	'hr',
	'img',
	'input',
	'link',
	'meta',
	'source',
	'track',
	'wbr',
]);
const STYLING = /^(class|style|ngClass|ngStyle)$|^(class|style|attr)\./;

/** The template text a file holds: the whole of an html file, the inline `template:` literals of a ts file. */
export function templateRegions(path: string, text: string): Region[] {
	if (path.endsWith('.html')) return [{ start: 0, end: text.length }];
	const regions: Region[] = [];
	for (const match of text.matchAll(/\btemplate\s*:\s*(['"`])/g)) {
		const quote = match[1];
		const start = match.index + match[0].length;
		const end = quote === '`' ? templateLiteralEnd(text, start) : text.indexOf(quote, start);
		if (end !== -1) regions.push({ start, end });
	}
	return regions;
}

function templateLiteralEnd(text: string, start: number): number {
	let depth = 0;
	for (let index = start; index < text.length; index++) {
		const char = text[index];
		if (char === '\\') index++;
		else if (char === '$' && text[index + 1] === '{') {
			depth++;
			index++;
		} else if (char === '}' && depth > 0) depth--;
		else if (char === '`' && depth === 0) return index;
	}
	return -1;
}

/** Every element of `tag` in a region, paired with its closing tag; null when the tags do not pair up. */
function elementsIn(text: string, region: Region, tag: string): Element[] | null {
	const slice = text.slice(region.start, region.end);
	const opens = scanTemplateTags(slice).filter((found) => found.name === tag);
	const raw = slice.match(new RegExp(`<${tag}(?=[\\s/>])`, 'gi'))?.length ?? 0;
	if (raw !== opens.length) return null;
	const tokens: { index: number; end: number; open: TemplateAttribute[] | null; selfClosing: boolean }[] = [];
	for (const open of opens) {
		const end = slice.indexOf('>', open.attributes.at(-1)?.end ?? open.start) + 1;
		tokens.push({ index: open.start, end, open: open.attributes, selfClosing: slice[end - 2] === '/' });
	}
	for (const close of slice.matchAll(new RegExp(`</${tag}\\s*>`, 'gi'))) {
		tokens.push({ index: close.index, end: close.index + close[0].length, open: null, selfClosing: false });
	}
	tokens.sort((a, b) => a.index - b.index);
	const stack: (typeof tokens)[number][] = [];
	const elements: Element[] = [];
	const at = (offset: number) => region.start + offset;
	for (const token of tokens) {
		if (token.open !== null && token.selfClosing) {
			elements.push({
				open: at(token.index),
				openEnd: at(token.end),
				close: at(token.end),
				closeEnd: at(token.end),
				selfClosing: true,
				attributes: shift(token.open, region.start),
			});
		} else if (token.open !== null) stack.push(token);
		else {
			const open = stack.pop();
			if (open === undefined || open.open === null) return null;
			elements.push({
				open: at(open.index),
				openEnd: at(open.end),
				close: at(token.index),
				closeEnd: at(token.end),
				selfClosing: false,
				attributes: shift(open.open, region.start),
			});
		}
	}
	return stack.length === 0 ? elements : null;
}

function shift(attributes: TemplateAttribute[], by: number): TemplateAttribute[] {
	return attributes.map((attribute) => ({
		...attribute,
		start: attribute.start + by,
		end: attribute.end + by,
		nameEnd: attribute.nameEnd + by,
		valueStart: attribute.valueStart + by,
	}));
}

/** What the root's content renders in place, so what replaces the root in the parent layout. */
interface RenderedChildren {
	/** Elements and text runs at the top level. */
	count: number;
	/** A top-level `@for` block, which renders any number of nodes. */
	repeats: boolean;
}

const CONTROL_FLOW =
	/@(?:else\s+if|if|else|switch|case|default|defer|placeholder|loading|error|empty)\b\s*(?:\((?:[^()]|\([^()]*\))*\))?\s*(?:;[^{]*)?\{|@let\s[^;]*;|[{}]/g;

function renderedChildren(content: string, overlay: string): RenderedChildren {
	let depth = 0;
	let count = 0;
	let text = '';
	let last = 0;
	for (const token of content.matchAll(/<(\/?)([A-Za-z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g)) {
		if (depth === 0) text += content.slice(last, token.index);
		last = token.index + token[0].length;
		const [, closing, name, attributes, selfClosing] = token;
		if (closing === '/') {
			depth--;
			continue;
		}
		const emptyOverlay = name === overlay && attributes.trim() === '';
		if (depth === 0 && !emptyOverlay && name !== 'ng-template' && !/\*\w*Portal\b/.test(attributes)) count++;
		if (selfClosing !== '/' && !VOID.has(name.toLowerCase())) depth++;
	}
	text += content.slice(last);
	const withoutComments = text.replace(/<!--[\s\S]*?-->/g, '');
	const repeats = /@for\b/.test(withoutComments);
	if (
		withoutComments
			.replace(/@for\b\s*\((?:[^()]|\([^()]*\))*\)/g, '')
			.replace(CONTROL_FLOW, '')
			.trim() !== ''
	)
		count++;
	return { count, repeats };
}

function attributeProblem(
	attribute: TemplateAttribute,
	declaration: RootDeclaration,
	componentText: string,
): string | null {
	const { name, kind, raw, value } = attribute;
	if (kind === 'star') return null;
	if (kind === 'ref') {
		if ((value === null || value === '') && !declaration.legacyDialog) {
			return `template ref ${raw} reads the element (a comment node on ng-container); use ${raw}="${[...declaration.exportAs][0] ?? declaration.part.attribute}"`;
		}
		const queried = new RegExp(
			`(?:view|content)Child(?:ren)?\\s*(?:\\.required)?\\s*(?:<[^>]*>)?\\s*\\(\\s*['"]${name}['"][^)]*\\bread\\s*:`,
			'i',
		);
		if (queried.test(componentText)) return `template ref ${raw} is queried with { read } in the component`;
		return null;
	}
	if (STYLING.test(name)) return `${raw} applies to the root element, which ng-container does not render`;
	if (name === 'dir')
		return `${raw} sets the direction of the root's children; on ng-container it reaches none of them`;
	if (kind === 'output') {
		return declaration.bindings.has(name)
			? null
			: `(${name}) listens on the root element and never fires on ng-container`;
	}
	if (declaration.bindings.has(name)) return null;
	return `${raw} is not an input of ${declaration.className}`;
}

export interface RootScanContext {
	declarations: RootDeclaration[];
	/** Folders that hold helm entry points: their code is left as generated. */
	helmDirs: string[];
	/** Selector references to a tag or its data-slot, by tag. */
	references: Map<string, string[]>;
	/** Why roots that need brain 2.0 stay elements, or null when the project's brain is new enough. */
	oldBrain: string | null;
}

/** The first brain that opens dialog and popover content in the content template's view container. */
export const BRAIN_FOR_CONTAINER_ROOTS = '2.0.0-0';

/**
 * Null when the workspace's `@spartan-ng/brain` is 2.0 or later, or is not an npm range (a workspace or path
 * reference, or no dependency at all, as in the spartan repository); otherwise the version it found.
 */
function oldBrainOf(tree: Tree): string | null {
	const manifest = JSON.parse(tree.read('package.json', 'utf-8') ?? '{}') as Record<string, Record<string, string>>;
	const range = manifest['dependencies']?.['@spartan-ng/brain'] ?? manifest['devDependencies']?.['@spartan-ng/brain'];
	if (range === undefined || semver.validRange(range) === null) return null;
	const lowest = semver.minVersion(range);
	if (lowest === null || semver.gte(lowest, BRAIN_FOR_CONTAINER_ROOTS, { includePrerelease: true })) return null;
	return range;
}

export function scanContext(tree: Tree, declarations: RootDeclaration[], parts: readonly RootPart[]): RootScanContext {
	const helmDirs = [...new Set(declarations.map((declaration) => parentOf(declaration.entryDir)))];
	const references = new Map<string, string[]>();
	visitFiles(tree, '.', (path) => {
		if (!STYLE_FILE.test(path) && !path.endsWith('.ts') && !path.endsWith('.html')) return;
		if (insideAny(path, helmDirs)) return;
		const text = tree.read(path, 'utf-8');
		if (!text) return;
		for (const part of parts) {
			for (const offset of selectorReferences(path, text, part)) {
				const list = references.get(part.tag) ?? [];
				list.push(`${path}:${lineOf(text, offset)}`);
				references.set(part.tag, list);
			}
		}
	});
	return { declarations, helmDirs, references, oldBrain: oldBrainOf(tree) };
}

/**
 * Offsets where a file selects a root by its tag or its data-slot: anywhere in a stylesheet or a
 * component's `styles`; in code and templates inside a query call (`querySelector`, `closest`,
 * `By.css`, Playwright `locator`, ...) or a Tailwind arbitrary variant. Prose that names the tag is not
 * a selector.
 */
function selectorReferences(path: string, text: string, part: RootPart): number[] {
	const tag = `(?<![<\\/\\w-])${part.tag}(?![\\w-])`;
	const slot = new RegExp(`slot=["']?${part.tag.replace(/^hlm-/, '')}["']?\\]`, 'g');
	const offsets = [...text.matchAll(slot)].map((match) => match.index);
	const anywhere = new RegExp(tag, 'g');
	if (STYLE_FILE.test(path)) return [...offsets, ...[...text.matchAll(anywhere)].map((match) => match.index)];
	const query = new RegExp(
		`\\b(?:querySelector(?:All)?|closest|matches|locator|css|\\$\\$?)\\s*\\(\\s*(['"\`])[^'"\`]*?${tag}`,
		'g',
	);
	const variant = new RegExp(`\\[&[^\\]\\s]*?${tag}[^\\]\\s]*\\]`, 'g');
	for (const pattern of [query, variant]) offsets.push(...[...text.matchAll(pattern)].map((match) => match.index));
	for (const styles of text.matchAll(/\bstyles\s*:\s*\[?\s*`/g)) {
		const start = styles.index + styles[0].length;
		const end = templateLiteralEnd(text, start);
		const css = text.slice(start, end === -1 ? text.length : end);
		offsets.push(...[...css.matchAll(anywhere)].map((match) => start + match.index));
	}
	return offsets;
}

function parentOf(path: string): string {
	return path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '.';
}

function insideAny(path: string, dirs: string[]): boolean {
	const normalized = path.replace(/^\.?\//, '');
	return dirs.some((dir) => normalized.startsWith(`${dir.replace(/^\.?\//, '')}/`));
}

/** The text of the component that owns a template: the file itself, or the ts file whose templateUrl names it. */
function componentTextOf(tree: Tree, path: string, text: string): string {
	if (!path.endsWith('.html')) return text;
	const dir = parentOf(path);
	const file = path.slice(path.lastIndexOf('/') + 1);
	for (const sibling of tree.children(dir)) {
		if (!sibling.endsWith('.ts')) continue;
		const content = tree.read(`${dir}/${sibling}`, 'utf-8') ?? '';
		if (new RegExp(`templateUrl\\s*:\\s*['"\`][^'"\`]*${file.replace(/\./g, '\\.')}['"\`]`).test(content))
			return content;
	}
	return '';
}

function declarationFor(tag: string, declarations: RootDeclaration[], componentText: string): RootDeclaration | string {
	const candidates = declarations.filter((declaration) => declaration.part.tag === tag);
	if (candidates.length === 0) return `no declaration of ${tag} was found in the workspace`;
	if (candidates.length === 1) return candidates[0];
	const imports = [...componentText.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
	const matching = candidates.filter((declaration) =>
		imports.some((specifier) => specifier === declaration.entry || specifier.endsWith(`/${declaration.entry}`)),
	);
	if (matching.length === 1) return matching[0];
	const entries = candidates.map((declaration) => declaration.entry).join(', ');
	return `${tag} is declared in several entry points (${entries}) and the component's imports do not say which one`;
}

/** Lists every root element in a file and, for those that can move, the edits that move them. */
export function scanFile(tree: Tree, path: string, context: RootScanContext, parts: readonly RootPart[]): RootUsage[] {
	if (!path.endsWith('.html') && !path.endsWith('.ts')) return [];
	if (insideAny(path, context.helmDirs)) return [];
	const text = tree.read(path, 'utf-8');
	if (!text || !parts.some((part) => text.includes(`<${part.tag}`))) return [];
	const componentText = componentTextOf(tree, path, text);
	const usages: RootUsage[] = [];
	for (const region of templateRegions(path, text)) {
		for (const part of parts) {
			const elements = elementsIn(text, region, part.tag);
			if (elements === null) {
				const first = text.indexOf(`<${part.tag}`, region.start);
				if (first !== -1 && first < region.end) {
					usages.push({
						path,
						line: lineOf(text, first),
						tag: part.tag,
						reason: `the <${part.tag}> tags in this template could not be paired up`,
						edits: [],
						rewrites: [],
					});
				}
				continue;
			}
			for (const element of elements) {
				const reason = reasonFor(text, element, part, context, componentText);
				usages.push({
					path,
					line: lineOf(text, element.open),
					tag: part.tag,
					reason,
					edits: reason === null ? editsFor(element, part) : [],
					rewrites: rewritesFor(text, element, part, context, componentText),
				});
			}
		}
	}
	return usages;
}

function reasonFor(
	text: string,
	element: Element,
	part: RootPart,
	context: RootScanContext,
	componentText: string,
): string | null {
	const declaration = declarationFor(part.tag, context.declarations, componentText);
	if (typeof declaration === 'string') return declaration;
	if (declaration.problem !== null) return `${declaration.problem} (${declaration.path})`;
	if (declaration.needsBrain2 && context.oldBrain !== null) {
		return `${declaration.className} needs @spartan-ng/brain 2.0 or later on an ng-container (found ${context.oldBrain}); older brain fails server-side hydration there (NG0500)`;
	}
	const references = context.references.get(part.tag) ?? [];
	if (references.length > 0) {
		const shown = references.slice(0, 3).join(', ');
		const more = references.length > 3 ? ` and ${references.length - 3} more` : '';
		return `the project selects ${part.tag} or its data-slot (${shown}${more})`;
	}
	for (const attribute of element.attributes) {
		const problem = attributeProblem(attribute, declaration, componentText);
		if (problem !== null) return problem;
	}
	if (element.selfClosing) return null;
	const children = renderedChildren(text.slice(element.openEnd, element.close), `${part.tag}-overlay`);
	if (children.repeats) {
		return 'it renders a @for block in place; without the wrapper each repeated node becomes a separate item of the parent layout';
	}
	if (children.count > 1) {
		return `it renders ${children.count} children in place (elements and text); without the wrapper they become separate items of the parent layout`;
	}
	return null;
}

function editsFor(element: Element, part: RootPart): RootEdit[] {
	const edits: RootEdit[] = [
		{ start: element.open + 1, end: element.open + 1 + part.tag.length, text: `ng-container ${part.attribute}` },
	];
	if (!element.selfClosing) edits.push({ start: element.close, end: element.closeEnd, text: '</ng-container>' });
	return edits;
}

/**
 * The edits a root that was a component needs on any version: a bare `#ref` read the component, and on a
 * directive it reads the element, so it gets the export name; an empty `<hlm-x-overlay />` written inside
 * the root is dropped, because the root now applies the overlay itself.
 */
function rewritesFor(
	text: string,
	element: Element,
	part: RootPart,
	context: RootScanContext,
	componentText: string,
): RootEdit[] {
	const declaration = declarationFor(part.tag, context.declarations, componentText);
	if (typeof declaration === 'string' || !declaration.legacyDialog) return [];
	const exportAs = [...declaration.exportAs][0] ?? part.attribute;
	const edits: RootEdit[] = element.attributes
		.filter((attribute) => attribute.kind === 'ref' && (attribute.value === null || attribute.value === ''))
		.map((attribute) => ({ start: attribute.nameEnd, end: attribute.end, text: `="${exportAs}"` }));
	if (!element.selfClosing) edits.push(...emptyOverlays(text, element.openEnd, element.close, `${part.tag}-overlay`));
	return edits;
}

/** The direct children `<tag />` or `<tag></tag>` with no attributes, each with its own line when it has one. */
function emptyOverlays(text: string, start: number, end: number, tag: string): RootEdit[] {
	const edits: RootEdit[] = [];
	let depth = 0;
	const tokens = /<(\/?)([A-Za-z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
	tokens.lastIndex = start;
	for (let token = tokens.exec(text); token !== null && token.index < end; token = tokens.exec(text)) {
		const [whole, closing, name, attributes, selfClosing] = token;
		if (closing === '/') {
			depth--;
			continue;
		}
		const opens = selfClosing !== '/' && !VOID.has(name.toLowerCase());
		if (depth === 0 && name === tag && attributes.trim() === '') {
			let to = token.index + whole.length;
			if (opens) {
				const close = new RegExp(`^\\s*</${tag}\\s*>`).exec(text.slice(to));
				if (close === null) {
					depth++;
					continue;
				}
				to += close[0].length;
				tokens.lastIndex = to;
			}
			edits.push(ownLine(text, token.index, to));
			continue;
		}
		if (opens) depth++;
	}
	return edits;
}

/** Widens a removal to its whole line when nothing else is on that line. */
function ownLine(text: string, start: number, end: number): RootEdit {
	const lineStart = text.lastIndexOf('\n', start - 1) + 1;
	const lineEnd = text.indexOf('\n', end);
	const before = text.slice(lineStart, start);
	const after = text.slice(end, lineEnd === -1 ? text.length : lineEnd);
	if (before.trim() === '' && after.trim() === '' && lineEnd !== -1) {
		return { start: lineStart, end: lineEnd + 1, text: '' };
	}
	return { start, end, text: '' };
}
