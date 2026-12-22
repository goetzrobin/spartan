import ts from 'typescript';
import {
	applyEdits,
	closeTagStart,
	type Edit,
	openTagEnd,
	removeAttribute,
	renameAttribute,
} from '../healthcheck/utils/overlay-migration';
import { scanTemplateTags, type TemplateAttribute, type TemplateTag } from '../healthcheck/utils/template-tags';

/** What the fix changes in a template: the root of brain, and the parts only the select of 1.x had. */
const CHANGED = /<(?:brn-select|hlm-option|hlm-select-scroll-(?:up|down))(?![\w-])/;
/** The same for the helm select of 2.0, where the trigger is a button. */
const CHANGED_IN_2 = /<(?:brn-select|hlm-option|hlm-select-scroll-(?:up|down)|hlm-select-trigger)(?![\w-])/;

/** The helm select that the templates of a workspace are for. */
export interface SelectTarget {
	/** Brain is 2.0 or later: a select can be `multiple`, and its content always has scroll buttons. */
	isOn2: boolean;
	/** The helm copy of the workspace is the one of 2.0. A workspace gets it after brain, in a step of its own. */
	hasHelmOf2: boolean;
}

export const changedSelect = ({ hasHelmOf2 }: SelectTarget): RegExp => (hasHelmOf2 ? CHANGED_IN_2 : CHANGED);

/** An element of the select, of 1.x or of today. */
const SELECT_ELEMENT = /<\/?(?:brn-select|hlm-select|hlm-option)(?![a-z])/;
/**
 * The inputs and outputs of the 1.x root that the helm select does not have, or has with another meaning. Some of them
 * compile and do nothing. `multiple` is an input again in 2.0.
 */
const GONE_FROM_ROOT = ['open', 'openedChange', 'closeDelay'];

interface Element {
	tag: TemplateTag;
	/** The `>` of the opening tag. */
	openEnd: number;
	/** The start of the closing tag, or null for an element that closes itself. */
	close: number | null;
}

/**
 * The attributes of 1.x that wrote the value or its placeholder. In 2.0 nothing has them: they compile, the trigger
 * stays empty, and the placeholder never goes away.
 */
const VALUE_ATTRIBUTE =
	/[\s*[](?:hlmSelectValue(?:Template|s|sContent)?|brnSelectValue(?:Template|s)|(?:hlm|brn)SelectPlaceholder)(?=[\s=>/\]])/;

const GROUP = '<hlm-select-group>';
const blank = (part: string) => part.replace(/[^\n]/g, ' ');
const withoutComments = (template: string) => template.replace(/<!--[\s\S]*?-->/g, blank);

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

/** The elements with an attribute, or null when one of them cannot be read whole. */
function having(template: string, attribute: string): Element[] | null {
	if (!template.includes(attribute)) return [];
	const has = (tag: TemplateTag) => tag.attributes.some(({ name, kind }) => name === attribute && kind !== 'ref');
	const names = [
		...new Set(
			scanTemplateTags(template)
				.filter(has)
				.map(({ name }) => name),
		),
	];
	if (names.length === 0) return [];
	return elementsOf(template, new RegExp(`^(?:${names.join('|')})$`))?.filter(({ tag }) => has(tag)) ?? null;
}

const isInside = ({ tag }: Element, { openEnd, close }: Element) =>
	close !== null && tag.start > openEnd && tag.start < close;

const renamed = ({ tag, close }: Element, to: string): Edit[] => {
	const at = (start: number) => ({ start, end: start + tag.name.length, text: to });
	return close === null ? [at(tag.start + 1)] : [at(tag.start + 1), at(close + 2)];
};

/** The placeholder of a root, with its translation marker, which 2.0 has on the value. Null when no value takes it. */
function movePlaceholder(source: string, root: Element, values: Element[]): Edit[] | null {
	const isMoved = ({ name, kind }: TemplateAttribute) =>
		kind !== 'ref' && (name === 'placeholder' || name === 'i18n-placeholder');
	const moved = root.tag.attributes.filter(isMoved);
	if (moved.length === 0) return [];
	const targets = values.filter((value) => isInside(value, root));
	if (targets.length === 0 || targets.some(({ tag }) => tag.attributes.some(isMoved))) return null;
	const text = moved.map(({ start, end }) => ` ${source.slice(start, end)}`).join('');
	return [
		...moved.map((attribute) => removeAttribute(source, attribute)),
		...targets.map(({ tag }) => {
			const offset = tag.start + 1 + tag.name.length;
			return { start: offset, end: offset, text };
		}),
	];
}

/** Whether an expression is text: each value it can have is a string, null or undefined. */
function isText(node: ts.Expression): boolean {
	if (isString(node)) return true;
	if (ts.isParenthesizedExpression(node)) return isText(node.expression);
	if (ts.isConditionalExpression(node)) return isText(node.whenTrue) && isText(node.whenFalse);
	if (ts.isBinaryExpression(node)) {
		const { kind } = node.operatorToken;
		const isEither = kind === ts.SyntaxKind.BarBarToken || kind === ts.SyntaxKind.QuestionQuestionToken;
		return isEither && isText(node.left) && isText(node.right);
	}
	return node.kind === ts.SyntaxKind.NullKeyword || (ts.isIdentifier(node) && node.text === 'undefined');
}

/** Whether an expression is always a string. A sum with a string in it is one. */
function isString(node: ts.Expression): boolean {
	if (ts.isParenthesizedExpression(node)) return isString(node.expression);
	if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
		return isString(node.left) || isString(node.right);
	}
	return ts.isStringLiteralLike(node) || ts.isTemplateExpression(node);
}

/** Whether a bound class can be more than text, such as a list, an object or false. A button takes only text. */
function isUnsafeClass({ raw, value }: TemplateAttribute): boolean {
	if (raw !== '[class]' && raw !== 'bind-class') return false;
	// a template in a string of TypeScript has its quotes escaped
	const code = (value ?? '').replace(/\\(['"`])/g, '$1');
	const { statements } = ts.createSourceFile('class.ts', `(${code}\n)`, ts.ScriptTarget.Latest);
	const [statement] = statements;
	return statements.length !== 1 || !ts.isExpressionStatement(statement) || !isText(statement.expression);
}

/**
 * The trigger of 2.0, a button that holds its icon. Null when a person has to look: it sets the validity, which is on
 * the root now, it is disabled, which did nothing before, a reference to it gives the element now, a button may not
 * take its classes, or its own icon may stand for the default one.
 */
function toButton({ tag, openEnd, close }: Element, icons: Element[]): Edit[] | null {
	const has = (name: string) => tag.attributes.some((attribute) => attribute.name === name && attribute.kind !== 'ref');
	if (has('forceInvalid') || has('disabled') || (has('id') && has('buttonId'))) return null;
	if (tag.attributes.some(isUnsafeClass)) return null;
	if (tag.attributes.some(({ kind, value }) => kind === 'ref' && value === null)) return null;
	if (icons.some((icon) => isInside(icon, { tag, openEnd, close }))) return null;
	const end = tag.start + 1 + tag.name.length;
	const icon = '<hlm-select-trigger-icon /></button>';
	return [
		{ start: tag.start + 1, end, text: 'button hlmSelectTrigger' },
		...tag.attributes
			.filter(({ name, kind }) => name === 'buttonId' && kind !== 'ref')
			.map((attribute) => renameAttribute(attribute, 'id')),
		// the icon stands before the closing tag, or the element closes itself
		close === null
			? { start: openEnd - 1, end: openEnd + 1, text: `>${icon}` }
			: { start: close, end: close + 2 + tag.name.length, text: icon.slice(0, -1) },
	];
}

/** The portal and the group of a content, and the buttons of `scrolls`. Null when it has another structural directive. */
function wrapContent(content: Element, groups: Element[], portals: Element[], scrolls: Element[]): Edit[] | null {
	const { tag, openEnd, close } = content;
	if (close === null) return null;
	const stars = tag.attributes.filter(({ kind }) => kind === 'star');
	if (stars.some(({ name }) => name !== 'hlmSelectPortal')) return null;
	const offset = tag.start + 1 + tag.name.length;
	const edits: Edit[] = [];
	if (stars.length === 0 && !portals.some((portal) => isInside(content, portal))) {
		edits.push({ start: offset, end: offset, text: ' *hlmSelectPortal' });
		if (!groups.some((group) => isInside(group, content))) {
			edits.push({ start: openEnd + 1, end: openEnd + 1, text: GROUP });
			edits.push({ start: close, end: close, text: '</hlm-select-group>' });
		}
	}
	const hasScroll = tag.attributes.some(({ name }) => name === 'showScroll');
	if (!hasScroll && scrolls.some((scroll) => isInside(scroll, content))) {
		edits.push({ start: offset, end: offset, text: ' showScroll' });
	}
	return edits;
}

/**
 * The changes that make a template use the helm select in place of the 1.x one, or null when it needs a person. `text`
 * is the template to read, and `source` the one as written, with its expressions.
 */
function editsOf(text: string, source: string, { isOn2, hasHelmOf2 }: SelectTarget): Edit[] | null {
	const template = withoutComments(text);
	if (!SELECT_ELEMENT.test(template)) return [];
	if (hasHelmOf2 && VALUE_ATTRIBUTE.test(template)) return null;
	const elements = elementsOf(template, /^(?:brn-select|hlm-select|hlm-option)(?:-|$)/);
	if (elements === null) return null;
	const wrappers = template.includes('hlmSelectPortal') ? elementsOf(template, /^ng-(?:template|container)$/) : [];
	if (wrappers === null) return null;
	// a closing tag whose element starts in another string
	const closing = [...template.matchAll(/<\/(?:brn-select|hlm-select|hlm-option)(?![a-z])/g)].length;
	if (closing !== elements.filter(({ close }) => close !== null).length) return null;

	const named = (...names: string[]) => elements.filter(({ tag }) => names.includes(tag.name));
	const portals = wrappers.filter(({ tag }) => tag.attributes.some(({ name }) => name === 'hlmSelectPortal'));
	const roots = named('brn-select', 'hlm-select');
	const scrolls = named('hlm-select-scroll-up', 'hlm-select-scroll-down');
	// a select in a select, and a root without content
	if (roots.some((root) => roots.some((other) => isInside(root, other)))) return null;
	if (named('brn-select').some(({ close }) => close === null)) return null;
	const isGone = ({ name, kind }: TemplateAttribute) =>
		kind !== 'ref' &&
		(GONE_FROM_ROOT.includes(name) ||
			(name === 'multiple' && !isOn2) ||
			(!hasHelmOf2 && (name === 'openChange' || name === 'compareWith')));
	if (roots.some(({ tag }) => tag.attributes.some(isGone))) return null;

	const groupsByAttribute = having(template, 'hlmSelectGroup');
	if (groupsByAttribute === null) return null;
	const groups = [...named('hlm-select-group'), ...groupsByAttribute];
	const contents = named('hlm-select-content').map((content) => ({
		content,
		edits: wrapContent(content, groups, portals, isOn2 ? [] : scrolls),
	}));
	// a label of 2.0 throws outside a group
	const isGrouped = (label: Element) =>
		groups.some((group) => isInside(label, group)) ||
		contents.some(
			({ content, edits }) => isInside(label, content) && edits?.some(({ text: added }) => added === GROUP),
		);
	if (hasHelmOf2) {
		const labels = having(template, 'hlmSelectLabel');
		if (labels === null || ![...labels, ...named('hlm-select-label')].every(isGrouped)) return null;
	}
	const icons = hasHelmOf2 && template.includes('<ng-icon') ? elementsOf(template, /^ng-icon$/) : [];
	if (icons === null) return null;
	const ownIcons = icons.filter(({ tag }) => tag.attributes.some(({ name }) => name === 'hlm'));

	const changes: (Edit[] | null)[] = [
		...roots.map((root) => movePlaceholder(source, root, named('hlm-select-value'))),
		...contents.map(({ edits }) => edits),
		...roots.map(({ tag }) =>
			// the early select called the function in both orders itself, and the one of 2.0 never calls it with null
			tag.attributes
				.filter(({ name, kind }) => name === 'compareWith' && kind !== 'ref')
				.map((attribute) => renameAttribute(attribute, 'isItemEqualToValue')),
		),
		...(hasHelmOf2 ? named('hlm-select-trigger').map((trigger) => toButton(trigger, ownIcons)) : []),
		...named('brn-select').map((root) => renamed(root, 'hlm-select')),
		...named('hlm-option').map((option) => renamed(option, 'hlm-select-item')),
		...scrolls.map(({ tag, openEnd, close }) => [
			{ start: tag.start, end: close === null ? openEnd + 1 : template.indexOf('>', close) + 1, text: '' },
		]),
	];
	return changes.includes(null) ? null : changes.flatMap((change) => change ?? []);
}

/**
 * The strings of a TypeScript file, which can be templates. Comments and code are none. A template literal is one
 * string, with its expressions blanked out; a string inside an expression is one of its own.
 */
function stringsOf(content: string): { start: number; text: string; source: string }[] {
	const strings: { start: number; text: string; source: string }[] = [];
	const walk = (node: ts.Node) => {
		if (ts.isStringLiteralLike(node))
			strings.push({ start: node.getStart(), text: node.getText(), source: node.getText() });
		if (ts.isTemplateExpression(node)) {
			const start = node.getStart();
			let text = node.getText();
			for (const { expression } of node.templateSpans) {
				const [from, to] = [expression.pos - 2 - start, expression.end + 1 - start];
				text = text.slice(0, from) + blank(text.slice(from, to)) + text.slice(to);
			}
			strings.push({ start, text, source: node.getText() });
		}
		ts.forEachChild(node, walk);
	};
	walk(ts.createSourceFile('file.ts', content, ts.ScriptTarget.Latest, true));
	return strings;
}

/**
 * The templates of a file with the helm select in place of the 1.x one, or null when one of them needs a person. A file
 * without a part of 1.x stays as it is.
 */
export function convertSelectTemplates(file: string, content: string, target: SelectTarget): string | null {
	// an element of brain below the root has no helm element that does the same; 2.0 has one for the value again
	if (/<brn-select-/.test(content) && (!target.hasHelmOf2 || CHANGED.test(content))) return null;
	const changed = changedSelect(target);
	if (!changed.test(content)) return content;
	const strings = file.endsWith('.ts') ? stringsOf(content) : [{ start: 0, text: content, source: content }];
	if (!strings.some(({ text }) => changed.test(withoutComments(text)))) return content;
	const edits: Edit[] = [];
	for (const { start, text, source } of strings) {
		const own = editsOf(text, source, target);
		if (own === null) return null;
		edits.push(...own.map((edit) => ({ ...edit, start: edit.start + start, end: edit.end + start })));
	}
	// a string of its own in an expression that moves
	const sorted = [...edits].sort((a, b) => a.start - b.start || a.end - b.end);
	if (sorted.some(({ start }, index) => index > 0 && start < sorted[index - 1].end)) return null;
	return applyEdits(content, [{ row: '', line: 0, found: '', edits }]);
}
