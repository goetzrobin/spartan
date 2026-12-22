import ts from 'typescript';
import {
	applyEdits,
	closeTagStart,
	type Edit,
	openTagEnd,
	removeAttribute,
} from '../healthcheck/utils/overlay-migration';
import { scanTemplateTags, type TemplateTag } from '../healthcheck/utils/template-tags';

/** What the fix changes in a template: the root of brain, and the parts only the select of 1.x had. */
export const CHANGED_SELECT = /<(?:brn-select|hlm-option|hlm-select-scroll-(?:up|down))(?![\w-])/;

interface Element {
	tag: TemplateTag;
	/** The `>` of the opening tag. */
	openEnd: number;
	/** The start of the closing tag, or null for an element that closes itself. */
	close: number | null;
}

const blank = (part: string) => part.replace(/[^\n]/g, ' ');

/**
 * The elements of a template, or null when one of `names` cannot be read whole: it has no closing tag here, or a
 * syntax the scanner does not know.
 */
function elementsOf(template: string, names: RegExp): Element[] | null {
	const elements: Element[] = [];
	const tags = scanTemplateTags(template).filter(({ name }) => names.test(name));
	const written = [...template.matchAll(/<([a-z][\w-]*)/gi)].filter(([, name]) => names.test(name.toLowerCase()));
	if (written.length !== tags.length) return null;
	for (const tag of tags) {
		const openEnd = openTagEnd(template, tag);
		if (openEnd === -1) return null;
		const close = template[openEnd - 1] === '/' ? null : closeTagStart(template, tag);
		if (close === -1) return null;
		elements.push({ tag, openEnd, close });
	}
	return elements;
}

const isInside = ({ tag }: Element, { openEnd, close }: Element) =>
	close !== null && tag.start > openEnd && tag.start < close;

const renamed = ({ tag, close }: Element, to: string): Edit[] => {
	const at = (start: number) => ({ start, end: start + tag.name.length, text: to });
	return close === null ? [at(tag.start + 1)] : [at(tag.start + 1), at(close + 2)];
};

/** The placeholder of a root, with its translation marker, which 2.0 has on the value. Null when no value takes it. */
function movePlaceholder(template: string, root: Element, values: Element[]): Edit[] | null {
	const isMoved = ({ name }: { name: string }) => name === 'placeholder' || name === 'i18n-placeholder';
	const moved = root.tag.attributes.filter(isMoved);
	if (moved.length === 0) return [];
	const targets = values.filter((value) => isInside(value, root));
	if (targets.length === 0 || targets.some(({ tag }) => tag.attributes.some(isMoved))) return null;
	const text = moved.map(({ start, end }) => ` ${template.slice(start, end)}`).join('');
	return [
		...moved.map((attribute) => removeAttribute(template, attribute)),
		...targets.map(({ tag }) => {
			const offset = tag.start + 1 + tag.name.length;
			return { start: offset, end: offset, text };
		}),
	];
}

/** The portal and the group a content needs in 2.0. Null when the content has another structural directive. */
function wrapContent(content: Element, groups: Element[], portals: Element[]): Edit[] | null {
	const { tag, openEnd, close } = content;
	if (close === null) return null;
	const stars = tag.attributes.filter(({ kind }) => kind === 'star');
	if (stars.some(({ name }) => name !== 'hlmSelectPortal')) return null;
	const edits: Edit[] = [];
	if (stars.length === 0 && !portals.some((portal) => isInside(content, portal))) {
		const offset = tag.start + 1 + tag.name.length;
		edits.push({ start: offset, end: offset, text: ' *hlmSelectPortal' });
		if (!groups.some((group) => isInside(group, content))) {
			edits.push({ start: openEnd + 1, end: openEnd + 1, text: '<hlm-select-group>' });
			edits.push({ start: close, end: close, text: '</hlm-select-group>' });
		}
	}
	return edits;
}

/** A template with the helm select in place of the 1.x one, or null when a part of it needs a person. */
function convertTemplate(source: string): string | null {
	const template = source.replace(/<!--[\s\S]*?(?:-->|$)/g, blank);
	if (!CHANGED_SELECT.test(template)) return source;
	const elements = elementsOf(template, /^(?:brn-select|hlm-select|hlm-option)(?:-|$)/);
	const wrappers = elementsOf(template, /^ng-template$/);
	if (elements === null || wrappers === null) return null;

	const named = (...names: string[]) => elements.filter(({ tag }) => names.includes(tag.name));
	const portals = wrappers.filter(({ tag }) => tag.attributes.some(({ name }) => name === 'hlmSelectPortal'));
	const roots = named('brn-select', 'hlm-select');
	// a select in a select, and a root without content
	if (roots.some((root) => roots.some((other) => isInside(root, other)))) return null;
	if (named('brn-select').some(({ close }) => close === null)) return null;

	const changes: (Edit[] | null)[] = [
		...roots.map((root) => movePlaceholder(template, root, named('hlm-select-value'))),
		...named('hlm-select-content').map((content) => wrapContent(content, named('hlm-select-group'), portals)),
		...named('brn-select').map((root) => renamed(root, 'hlm-select')),
		...named('hlm-option').map((option) => renamed(option, 'hlm-select-item')),
		...named('hlm-select-scroll-up', 'hlm-select-scroll-down').map(({ tag, openEnd, close }) => [
			{ start: tag.start, end: close === null ? openEnd + 1 : template.indexOf('>', close) + 1, text: '' },
		]),
	];
	const edits = changes.flatMap((change) => change ?? []);
	return changes.includes(null) ? null : applyEdits(source, [{ row: '', line: 0, found: '', edits }]);
}

/** Where the text of a TypeScript file can be a template: in its strings, and not in its comments or its code. */
function stringsOf(content: string): { start: number; end: number }[] {
	const strings: { start: number; end: number }[] = [];
	const walk = (node: ts.Node) => {
		if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) {
			strings.push({ start: node.getStart(), end: node.end });
		}
		ts.forEachChild(node, walk);
	};
	walk(ts.createSourceFile('file.ts', content, ts.ScriptTarget.Latest, true));
	return strings;
}

/** The templates of a file with the helm select in place of the 1.x one, or null when one of them needs a person. */
export function convertSelectTemplates(file: string, content: string): string | null {
	if (!CHANGED_SELECT.test(content)) return content;
	if (!file.endsWith('.ts')) return convertTemplate(content);
	let result = '';
	let offset = 0;
	for (const { start, end } of stringsOf(content)) {
		const text = content.slice(start, end);
		if (!CHANGED_SELECT.test(text)) continue;
		const converted = convertTemplate(text);
		if (converted === null) return null;
		result += content.slice(offset, start) + converted;
		offset = end;
	}
	return result + content.slice(offset);
}
