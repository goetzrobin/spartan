import type { DecoratedClass } from './component-parts';
import { closeTagStart, type Edit, openTagEnd, removeAttribute, renameAttribute } from './overlay-migration';
import { type TemplateAttribute, type TemplateTag, VOID_ELEMENTS } from './template-tags';
import type { TemplateAncestor, TemplateElement } from './template-tree';
import { tooltipText } from './tooltip-text';

/** Where the 1.x inputs beside the text go. The outputs `show` and `hide` have no counterpart of their own. */
const TO_ROOT: Record<string, string> = { position: 'side', sideOffset: 'sideOffset', tooltipDisabled: 'disabled' };
const TO_TRIGGER: Record<string, string> = { showDelay: 'delay', hideDelay: 'closeDelay' };

/** Inputs of the 2.0 trigger: bound on the element they would reach the trigger, and a plain element would lose them. */
const TRIGGER_INPUTS = ['delay', 'closeDelay', 'closeOnClick', 'showOnOverflow', 'useTextContent', 'handle', 'payload'];
/** Attributes the 2.0 trigger writes itself, so the ones of the element would be lost. */
const TRIGGER_ATTRIBUTES = ['aria-describedby', 'attr.aria-describedby', 'attr.id'];
/** Structural directives that work the same on a container. */
const MOVABLE = ['ngIf', 'ngFor', 'ngSwitchCase', 'ngSwitchDefault'];
/** Helm parts that look for no popup around them. Any other part could take the tooltip for its popup. */
const NEUTRAL = ['hlm', 'hlmBtn', 'hlmInputGroupButton', 'hlmBadge', 'hlmKbd', 'hlmCardTitle', 'hlmIcon'];
const NEUTRAL_ELEMENTS = ['ng-icon', 'hlm-icon', 'hlm-spinner', 'ng-container'];
/** Helm components that select their children, so a container between them would hide the child. */
const SELECTING = /^hlm-?(?:avatar|carousel|radio|command|scroll-?area|date)/i;
/** Elements that give their content another namespace, where the tooltip content cannot be an HTML element. */
export const OPAQUE = ['svg', 'math'];

const isNative = (name: string) => !name.includes('-');
const isBound = ({ kind, value }: TemplateAttribute) =>
	kind === 'input' || kind === 'two-way' || (kind === 'plain' && !!value?.includes('{{'));

function isNeutral({ name, attributes }: TemplateTag): boolean {
	return (
		(isNative(name) || NEUTRAL_ELEMENTS.includes(name)) &&
		attributes.every((attribute) => !/^(?:hlm|brn|mat|cdk)/.test(attribute.name) || NEUTRAL.includes(attribute.name))
	);
}

/** Whether the element around has no way to select its children by what they are. */
export function keepsChildren(ancestors: TemplateAncestor[]): boolean {
	const parent = ancestors.find(({ name }) => name !== 'ng-container' && name !== 'ng-template');
	if (parent === undefined) return true;
	if (parent.tag === undefined || SELECTING.test(parent.name)) return false;
	if (!isNative(parent.name) && !parent.name.startsWith('hlm-')) return false;
	return parent.tag.attributes.every(({ name }) => !SELECTING.test(name) && !/^(?:mat|cdk)/.test(name));
}

/** Whether the component reads the 1.x tooltip of its template. */
export const readsTooltip = (component: string) =>
	/(?:viewChild|contentChild|inject)\w*(?:\.required)?\s*(?:<[^()]*>)?\s*\(\s*(?:Hlm|Brn)Tooltip\b/i.test(component);

/** Whether the component of a template imports every part of the helm tooltip. */
export const importsTooltipParts = (owner: DecoratedClass | null | undefined) =>
	/\bHlmTooltipImports\b/.test(owner?.imports ?? '');

/**
 * The edits that make a 1.x tooltip a 2.0 one, or null when the template does not show that it holds a text and that
 * the element keeps working: a root around it, the trigger on it and the text in a portal behind it. `text` is the
 * template the elements come from. The trigger gets the delay of 0 that 1.x had, and the content its arrow. An app
 * with a delay of its own (`hasOwnDelay`) gets no delay written, because that would win over its config. A text that
 * can be empty disables the root while it is.
 */
export function tooltipRewrite(
	text: string,
	{ tag, ancestors }: TemplateElement,
	elements: readonly TemplateElement[],
	content: TemplateAttribute,
	hasOwnDelay: boolean,
): Edit[] | null {
	const { attributes } = tag;
	const shown = tooltipText(content);
	if (content.name !== 'hlmTooltip' || shown === null) return null;
	if (shown.maybeEmpty !== null && attributes.some(({ name }) => name === 'tooltipDisabled')) return null;

	const own = [content.name, ...Object.keys(TO_ROOT), ...Object.keys(TO_TRIGGER)];
	const isInput = ({ kind }: TemplateAttribute) => kind === 'plain' || kind === 'input';
	const isOwn = (attribute: TemplateAttribute) => own.includes(attribute.name) && isInput(attribute);
	const others = attributes.filter((attribute) => !isOwn(attribute));
	if (!isNeutral({ ...tag, attributes: others }) || tag.name === 'ng-container' || !keepsChildren(ancestors))
		return null;
	if (attributes.filter(({ name, kind }) => name === content.name && kind !== 'ref').length > 1) return null;
	if (
		ancestors.some(({ name, written }) => OPAQUE.includes(name) || /\s(?:i18n|ngNonBindable)(?=[\s=>/])/.test(written))
	) {
		return null;
	}
	const isButton = others.some(({ name }) => name === 'hlmBtn');
	const blocks = ({ name, kind, value: target }: TemplateAttribute) =>
		(kind === 'ref' && /Tooltip$/.test(target ?? '')) ||
		(kind === 'star' && !MOVABLE.includes(name)) ||
		(kind === 'output' && (name === 'show' || name === 'hide')) ||
		name === 'i18n-hlmTooltip' ||
		TRIGGER_INPUTS.includes(name) ||
		TRIGGER_ATTRIBUTES.includes(name);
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
	// the closing tags and text aside, every tag inside has to be one the scanner can read
	const written = [...text.slice(openEnd + 1, end).matchAll(/<[a-z]/gi)].length;
	const inside = elements.filter((inner) => inner.tag.start > tag.start && inner.tag.start < end);
	if (written !== inside.length) return null;
	if (inside.some((inner) => !isNeutral(inner.tag))) return null;

	const toRoot = attributes.filter(
		(attribute) => (attribute.name in TO_ROOT && isInput(attribute)) || attribute.kind === 'star',
	);
	const moved = toRoot.map((attribute) => {
		const source = text.slice(attribute.start, attribute.end);
		return ` ${source.replace(attribute.name, TO_ROOT[attribute.name] ?? attribute.name)}`;
	});
	const quote = text[content.valueStart - 1];
	if (quote !== '"' && quote !== "'") return null;
	if (shown.maybeEmpty !== null) moved.push(` [disabled]=${quote}!(${shown.maybeEmpty})${quote}`);
	const needsDelay = !hasOwnDelay && !attributes.some(({ name }) => name === 'showDelay');
	return [
		{ start: tag.start, end: tag.start, text: `<ng-container hlmTooltip${moved.join('')}>` },
		{
			start: content.start,
			end: content.end,
			text: `hlmTooltipTrigger${needsDelay ? ' delay=' + quote + '0' + quote : ''}`,
		},
		...toRoot.map((attribute) => removeAttribute(text, attribute)),
		...attributes
			.filter((attribute) => attribute.name in TO_TRIGGER && isInput(attribute))
			.map((attribute) => renameAttribute(attribute, TO_TRIGGER[attribute.name])),
		{
			start: end,
			end,
			text: `<hlm-tooltip-content *hlmTooltipPortal>${shown.content}<hlm-tooltip-arrow /></hlm-tooltip-content></ng-container>`,
		},
	];
}
