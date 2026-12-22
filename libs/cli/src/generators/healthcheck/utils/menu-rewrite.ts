import type { DecoratedClass } from './component-parts';
import { closeTagStart, type Edit, openTagEnd, removeAttribute, renameAttribute } from './overlay-migration';
import type { TemplateAttribute, TemplateTag } from './template-tags';
import type { TemplateElement } from './template-tree';
import { keepsChildren, OPAQUE } from './tooltip-rewrite';

/** The helm parts a rewritten menu needs. A copy of 1.x has no content and no portal. */
export const MENU_PARTS = [
	'HlmDropdownMenu',
	'HlmDropdownMenuTrigger',
	'HlmDropdownMenuPortal',
	'HlmDropdownMenuContent',
	'HlmDropdownMenuItem',
	'HlmDropdownMenuGroup',
];

const TRIGGER = 'hlmDropdownMenuTrigger';
/** What the rows of the 1.x inputs of the trigger move to the root, with the same names. */
const TO_ROOT = ['side', 'align'];
/** The directives a trigger can have beside it. Another one can bring a popover of its own, or look for one. */
const BESIDE_TRIGGER = [TRIGGER, 'hlm', 'hlmBtn', 'hlmInputGroupButton', 'hlmTooltip'];
/** Inputs of the 2.0 trigger that had no meaning on a 1.x one, and attributes it writes itself. */
const TAKEN_BY_TRIGGER =
	/^(?:openOnHover|delay|closeDelay|handle|payload|(?:attr\.)?(?:role|aria-haspopup|aria-expanded|aria-controls))$/;
/** The parts whose change needs a decision: a value for a radio item, a state for a checkbox, a submenu. */
const NEEDS_PERSON =
	/^(?:hlm-?dropdown-?menu(?:-?(?:sub|checkbox|radio|trigger)[\w-]*|-item-sub-indicator)?|hlm-?(?:context-?menu|menubar)[\w-]*|cdk(?:Menu|ContextMenu|TargetMenu)\w*|keepOpen)$/i;
/** The names of an item, a label and a group, as an attribute and as an element. */
const ITEM = ['hlmDropdownMenuItem', 'hlm-dropdown-menu-item'];
const LABEL = ['hlmDropdownMenuLabel', 'hlm-dropdown-menu-label'];
const GROUP = ['hlmDropdownMenuGroup', 'hlm-dropdown-menu-group'];
/** What ends the items a label names. */
const SEPARATOR = ['hlmDropdownMenuSeparator', 'hlm-dropdown-menu-separator'];
const ENDS = [...SEPARATOR, ...GROUP, ...LABEL];
const OTHER_SEPARATOR = ['hr', 'hlmSeparator', 'hlm-separator', 'brnSeparator', 'brn-separator'];
/** What can take part in a form around it, in this file or in another. The content of 2.0 sees no form outside. */
const FORM_FIELD = /^(?:formControl|formControlName|formGroupName|formArrayName|ngModel|ngModelGroup)$/;

const isInput = ({ kind }: TemplateAttribute) => kind === 'plain' || kind === 'input';
const isPart = ({ name, attributes }: TemplateTag, names: string[]) =>
	names.includes(name) || attributes.some((own) => own.kind === 'plain' && names.includes(own.name));
const escaped = (name: string) => name.replaceAll('$', '\\$');

/** Whether the component of a template imports every part of the helm menu. */
export const importsMenuParts = (owner: DecoratedClass | null | undefined) =>
	/\bHlmDropdownMenuImports\b/.test(owner?.imports ?? '');

/** Whether code reads the menu or its template: it would find another class, or no template any more. */
export const readsMenu = (component: string, template: string) =>
	/\b(?:HlmDropdownMenu(?!Imports\b)\w*|CdkMenu\w*)\b/.test(component) ||
	new RegExp(`['"\`]${escaped(template)}['"\`]`).test(component);

/** The expressions outside the tags: of a text, a block, a variable and a message. Each is searched alone, as they nest. */
const IN_TEXT = [
	/\{\{([\s\S]*?)\}\}/g,
	/@[a-z][a-z ]*\(([\s\S]*?)\)\s*\{/g,
	/@let\s([^;]*);/g,
	/\{([^{},]*),\s*(?:plural|select)/g,
];

/** How often the expressions of a template use a name. Text and plain attributes are none. */
function usesOf(text: string, elements: readonly TemplateElement[], name: string): number {
	const word = new RegExp(`(?<![\\w$]|(?<!\\.\\.)\\.)${escaped(name)}(?![\\w$])`, 'g');
	const expressions = [
		...elements.flatMap(({ tag }) =>
			tag.attributes.flatMap(({ kind, value }) => (kind === 'plain' || kind === 'ref' ? [] : (value ?? ''))),
		),
		...IN_TEXT.flatMap((pattern) => [...text.matchAll(pattern)].map(([, expression]) => expression)),
	];
	return expressions.reduce((count, expression) => count + [...expression.matchAll(word)].length, 0);
}

/** The place after an element, or -1 when the scanner cannot tell. */
function endOf(text: string, tag: TemplateTag): number {
	const close = closeTagStart(text, tag);
	return close === -1 ? -1 : text.indexOf('>', close) + 1;
}

export interface MenuRewrite {
	edits: Edit[];
	/** The part of the file that the edits are for. */
	start: number;
	end: number;
}

/**
 * The edits that make a 1.x dropdown menu a 2.0 one, or null when a person has to look. They are for one shape: a
 * button that opens a template of the same file, which stands right beside it and which nothing else uses. The names of
 * the template are then the same in both places. `text` is the template the elements come from, without comments.
 */
export function menuRewrite(
	text: string,
	{ tag: trigger, ancestors }: TemplateElement,
	elements: readonly TemplateElement[],
	component: string,
): MenuRewrite | null {
	const { attributes } = trigger;
	const opens = attributes.filter(({ name, kind }) => name === TRIGGER && kind !== 'ref');
	const name = opens[0]?.value?.trim() ?? '';
	if (opens.length !== 1 || opens[0].kind !== 'input' || !/^[A-Za-z_$][\w$]*$/.test(name)) return null;
	if (trigger.name !== 'button' || !keepsChildren(ancestors)) return null;
	const isOpaque = ({ name: element, written }: { name: string; written: string }) =>
		OPAQUE.includes(element) || /\s(?:i18n|ngNonBindable)(?=[\s=>/])/.test(written);
	if (ancestors.some(isOpaque)) return null;

	const named = elements.filter(({ tag }) => tag.attributes.some((ref) => ref.kind === 'ref' && ref.name === name));
	if (named.length !== 1 || usesOf(text, elements, name) !== 1 || readsMenu(component, name)) return null;
	const [{ tag: template }] = named;
	if (template.name !== 'ng-template' || template.attributes.length !== 1) return null;

	const star = attributes.find(({ kind }) => kind === 'star');
	const isPlainIf = star?.name === 'ngIf' && !/;|\b(?:as|else|then|let)\b/.test(star.value ?? '');
	if (star !== undefined && !isPlainIf) return null;
	const blocks = (own: TemplateAttribute) => {
		const { name: attribute, kind, value } = own;
		return (
			(/^(?:hlm|brn|mat|cdk)/.test(attribute) && !BESIDE_TRIGGER.includes(attribute)) ||
			(kind === 'ref' && value !== null) ||
			TAKEN_BY_TRIGGER.test(attribute) ||
			(TO_ROOT.includes(attribute) && !isInput(own))
		);
	};
	if (attributes.some(blocks)) return null;

	const [triggerEnd, templateEnd] = [endOf(text, trigger), endOf(text, template)];
	if (triggerEnd === -1 || templateEnd === -1) return null;
	const isBefore = trigger.start < template.start;
	const between = isBefore ? text.slice(triggerEnd, template.start) : text.slice(templateEnd, trigger.start);
	if (between.trim() !== '') return null;

	const inside = elements.filter(({ tag }) => tag.start > template.start && tag.start < templateEnd);
	const content = inside[0]?.tag;
	if (content === undefined) return null;
	const [openEnd, templateClose] = [openTagEnd(text, template), closeTagStart(text, template)];
	const contentEnd = endOf(text, content);
	const beside = `${text.slice(openEnd + 1, content.start)}${text.slice(contentEnd, templateClose)}`;
	// every tag inside has to be one the scanner can read
	const written = [...text.slice(openEnd + 1, templateClose).matchAll(/<[a-z]/gi)].length;
	if (contentEnd === -1 || beside.trim() !== '' || written !== inside.length) return null;

	const contentEdits = renamedContent(text, content);
	const offset = content.attributes.find((attribute) => attribute.name === 'sideOffset');
	if (contentEdits === null || (offset !== undefined && !isPlainNumber(offset))) return null;
	const items: Edit[] = [];
	for (const { tag, ancestors: around } of inside.slice(1)) {
		if (NEEDS_PERSON.test(tag.name)) return null;
		const isInGroup =
			isPart(tag, GROUP) ||
			around.some((outer) => outer.tag && outer.tag.start > template.start && isPart(outer.tag, GROUP));
		if (isPart(tag, LABEL) && !isInGroup) {
			// 2.0 throws for a label without a group
			const end = endOfItems(text, tag, content, inside);
			if (end === -1) return null;
			items.push({ start: tag.start, end: tag.start, text: '<hlm-dropdown-menu-group>' });
			items.push({ start: end, end, text: '</hlm-dropdown-menu-group>' });
		}
		for (const attribute of tag.attributes) {
			if (attribute.kind !== 'ref' && NEEDS_PERSON.test(attribute.name)) return null;
			if (FORM_FIELD.test(attribute.name)) return null;
			if (attribute.name !== 'triggered' || !isPart(tag, ITEM)) continue;
			// the output of 2.0 sends other details
			if (attribute.kind !== 'output' || /\$event/.test(attribute.value ?? '')) return null;
			items.push(renameAttribute(attribute, 'activateDetails'));
		}
	}

	const moved = attributes.filter((attribute) => TO_ROOT.includes(attribute.name) || attribute === star);
	const inputs = moved.map(({ start, end }) => ` ${text.slice(start, end)}`).join('');
	// 1.x counted steps of 4px, on the content
	const quote = text[opens[0].valueStart - 1];
	if (quote !== '"' && quote !== "'") return null;
	const sideOffset = offset === undefined ? '' : ` sideOffset=${quote}${Number(offset.value) * 4}${quote}`;
	const [first, last] = isBefore ? [trigger.start, templateEnd] : [template.start, triggerEnd];
	return {
		start: first,
		end: last,
		edits: [
			{ start: first, end: first, text: `<ng-container hlmDropdownMenu${inputs}${sideOffset}>` },
			{ start: opens[0].start, end: opens[0].end, text: TRIGGER },
			...moved.map((attribute) => removeAttribute(text, attribute)),
			{ start: template.start, end: openEnd + 1, text: '' },
			...contentEdits,
			...(offset === undefined ? [] : [removeAttribute(text, offset)]),
			...items,
			{ start: templateClose, end: templateEnd, text: '' },
			{ start: last, end: last, text: '</ng-container>' },
		],
	};
}

/** The blocks that are open at the end of some markup, or -1 when a brace in it is none of a block. */
function openBlocks(markup: string): number {
	const OPEN = '\u0001';
	const code = markup
		.replace(/\{\{(?:'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|[^'"`])*?\}\}/g, '')
		.replace(/<\/?[A-Za-z](?:"[^"]*"|'[^']*'|[^>"'])*>/g, '')
		.replace(/@[a-z][a-z ]*(?:\([^{}]*\))?\s*\{/g, OPEN);
	if (code.includes('{')) return -1;
	let open = 0;
	for (const character of code) {
		if (character === OPEN) open++;
		if (character === '}' && --open < 0) return -1;
	}
	return open;
}

/**
 * The end of the items a label names, or -1 when a person has to say which these are. It is for a label that stands
 * directly in the list with an item behind it: they go up to the next separator, group or label, or to the end of the list.
 */
function endOfItems(text: string, label: TemplateTag, list: TemplateTag, inside: readonly TemplateElement[]): number {
	const isDirect = ({ ancestors }: TemplateElement) => ancestors[0]?.tag === list;
	const own = inside.find(({ tag }) => tag === label);
	if (own === undefined || !isDirect(own) || label.attributes.some(({ kind }) => kind === 'star')) return -1;
	if (openBlocks(text.slice(openTagEnd(text, list) + 1, label.start)) !== 0) return -1;
	// one that is there only on a condition leaves the items behind it to the label at other times
	const isPlainEnd = (end: TemplateElement) => isDirect(end) && !end.tag.attributes.some(({ kind }) => kind === 'star');
	const labelEnd = endOf(text, label);
	const behind = inside.filter(({ tag }) => tag.start >= labelEnd);
	const next = behind.find(({ tag }) => isPart(tag, ENDS));
	const limit = next?.tag.start ?? closeTagStart(text, list);
	if (labelEnd === 0 || labelEnd === -1 || (next !== undefined && !isPlainEnd(next))) return -1;
	const items = behind.filter(({ tag }) => tag.start < limit);
	if (!items.some(({ tag }) => isPart(tag, ITEM)) || items.some(({ tag }) => isPart(tag, OTHER_SEPARATOR))) return -1;
	if (openBlocks(text.slice(labelEnd, limit)) !== 0) return -1;
	return labelEnd + text.slice(labelEnd, limit).trimEnd().length;
}

const isPlainNumber = ({ kind, value }: TemplateAttribute) =>
	(kind === 'plain' || kind === 'input') && /^\d+(?:\.\d+)?$/.test(value?.trim() ?? '');

/** The 1.x list as the content of 2.0, in its portal, or null when it has what a person decides. */
function renamedContent(text: string, content: TemplateTag): Edit[] | null {
	const own = content.attributes.find(({ name, kind }) => name === 'hlmDropdownMenu' && kind === 'plain');
	const others = content.attributes.filter((attribute) => attribute !== own);
	const isKept = ({ name, kind, value }: TemplateAttribute) =>
		kind !== 'star' && kind !== 'ref' && !/^(?:hlm|brn|cdk|mat)/.test(name) && !/data-\[state/.test(value ?? '');
	if (!others.every(isKept)) return null;
	const portal = ' *hlmDropdownMenuPortal';
	if (own !== undefined) return [{ start: own.start, end: own.nameEnd, text: `hlmDropdownMenuContent${portal}` }];
	if (content.name !== 'hlm-dropdown-menu') return null;
	const close = closeTagStart(text, content) + 2;
	const nameEnd = content.start + 1 + content.name.length;
	return [
		{ start: content.start + 1, end: nameEnd, text: `hlm-dropdown-menu-content${portal}` },
		{ start: close, end: close + content.name.length, text: 'hlm-dropdown-menu-content' },
	];
}
