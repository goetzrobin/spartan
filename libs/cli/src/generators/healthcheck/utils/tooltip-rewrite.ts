import { closeTagStart, type Edit, openTagEnd, removeAttribute, renameAttribute } from './overlay-migration';
import { type TemplateAttribute, type TemplateTag, VOID_ELEMENTS } from './template-tags';
import type { TemplateAncestor, TemplateElement } from './template-tree';

/** Where the 1.x inputs beside the text go. The outputs `show` and `hide` have no counterpart of their own. */
const TO_ROOT: Record<string, string> = { position: 'side', sideOffset: 'sideOffset', tooltipDisabled: 'disabled' };
const TO_TRIGGER: Record<string, string> = { showDelay: 'delay', hideDelay: 'closeDelay' };

/** Inputs of the 2.0 trigger: bound on the element they would reach the trigger, and a plain element would lose them. */
const TRIGGER_INPUTS = ['delay', 'closeDelay', 'closeOnClick', 'showOnOverflow', 'useTextContent', 'handle', 'payload'];
/** Structural directives that work the same on a container. */
const MOVABLE = ['ngIf', 'ngFor', 'ngSwitchCase', 'ngSwitchDefault'];
/** Helm parts that look for no popup around them. Any other part could take the tooltip for its popup. */
const NEUTRAL = ['hlm', 'hlmBtn', 'hlmInputGroupButton', 'hlmBadge', 'hlmKbd', 'hlmCardTitle', 'hlmIcon'];
const NEUTRAL_ELEMENTS = ['ng-icon', 'hlm-icon', 'hlm-spinner', 'ng-container'];
/** Helm components that select their children, so a container between them would hide the child. */
const SELECTING = /^hlm-?(?:avatar|carousel|radio|command|scroll-?area|date)/i;
/** Characters that text content reads as syntax and an attribute does not. */
const SYNTAX = /[{}@<]/;

const isNative = (name: string) => !name.includes('-');
const isBound = ({ kind }: TemplateAttribute) => kind === 'input' || kind === 'two-way';

function isNeutral({ name, attributes }: TemplateTag): boolean {
	return (
		(isNative(name) || NEUTRAL_ELEMENTS.includes(name)) &&
		attributes.every((attribute) => !/^(?:hlm|brn|mat|cdk)/.test(attribute.name) || NEUTRAL.includes(attribute.name))
	);
}

/** Whether the element around has no way to select its children by what they are. */
function keepsChildren(ancestors: TemplateAncestor[]): boolean {
	const parent = ancestors.find(({ name }) => name !== 'ng-container' && name !== 'ng-template');
	if (parent === undefined) return true;
	if (parent.tag === undefined || SELECTING.test(parent.name)) return false;
	if (!isNative(parent.name) && !parent.name.startsWith('hlm-')) return false;
	return parent.tag.attributes.every(({ name }) => !SELECTING.test(name) && !/^(?:mat|cdk)/.test(name));
}

/** Whether the component has every part of the helm tooltip, and reads none of them. */
export function canRewriteTooltips(component: string | null): boolean {
	return (
		component !== null &&
		/\bHlmTooltipImports\b/.test(component) &&
		!/(?:viewChild|contentChild|inject)\w*(?:\.required)?\s*(?:<[^()]*>)?\s*\(\s*(?:Hlm|Brn)Tooltip\b/i.test(component)
	);
}

/**
 * The edits that make a 1.x tooltip with a fixed text a 2.0 one, or null when the template does not show that the
 * element keeps working: a root around it, the trigger on it and the text in a portal behind it. `text` is the
 * template the elements come from.
 */
export function tooltipRewrite(
	text: string,
	{ tag, ancestors }: TemplateElement,
	elements: readonly TemplateElement[],
	content: TemplateAttribute,
): Edit[] | null {
	const { attributes } = tag;
	const value = content.value ?? '';
	if (content.name !== 'hlmTooltip' || content.kind !== 'plain' || value.trim() === '' || SYNTAX.test(value))
		return null;

	const own = [content.name, ...Object.keys(TO_ROOT), ...Object.keys(TO_TRIGGER)];
	const others = attributes.filter(({ name }) => !own.includes(name));
	if (!isNeutral({ ...tag, attributes: others }) || tag.name === 'ng-container' || !keepsChildren(ancestors))
		return null;
	const isButton = others.some(({ name }) => name === 'hlmBtn');
	const blocks = ({ name, kind, value: target }: TemplateAttribute) =>
		(kind === 'ref' && /Tooltip$/.test(target ?? '')) ||
		(kind === 'star' && !MOVABLE.includes(name)) ||
		(kind === 'output' && (name === 'show' || name === 'hide')) ||
		name === 'i18n-hlmTooltip' ||
		TRIGGER_INPUTS.includes(name);
	if (
		others.some((attribute) => blocks(attribute) || (attribute.name === 'disabled' && isBound(attribute) && !isButton))
	) {
		return null;
	}

	const openEnd = openTagEnd(text, tag);
	if (openEnd === -1) return null;
	const isEmpty = text[openEnd - 1] === '/' || VOID_ELEMENTS.has(tag.name);
	const closing = isEmpty ? openEnd : closeTagStart(text, tag);
	if (closing === -1) return null;
	const end = text.indexOf('>', closing) + 1;
	if (elements.some((inner) => inner.tag.start > tag.start && inner.tag.start < end && !isNeutral(inner.tag)))
		return null;

	const toRoot = attributes.filter((attribute) => attribute.name in TO_ROOT || attribute.kind === 'star');
	const written = toRoot.map((attribute) => {
		const source = text.slice(attribute.start, attribute.end);
		return ` ${source.replace(attribute.name, TO_ROOT[attribute.name] ?? attribute.name)}`;
	});
	return [
		{ start: tag.start, end: tag.start, text: `<ng-container hlmTooltip${written.join('')}>` },
		{ start: content.start, end: content.end, text: 'hlmTooltipTrigger' },
		...toRoot.map((attribute) => removeAttribute(text, attribute)),
		...attributes
			.filter(({ name }) => name in TO_TRIGGER)
			.map((attribute) => renameAttribute(attribute, TO_TRIGGER[attribute.name])),
		{ start: end, end, text: `<hlm-tooltip-content *hlmTooltipPortal>${value}</hlm-tooltip-content></ng-container>` },
	];
}
