import { closeTagStart } from './overlay-migration';
import type { TemplateTag } from './template-tags';

/** What the 1.x content part of one library is in 2.0. */
export interface BrainPart {
	library: string;
	/** The name of the library in a class, for example `AlertDialog`. */
	name: string;
	/** The 1.x name after `brn`, for example `DialogContent`. */
	from: string;
	/** The 2.0 name after `brn`, for example `DialogPopup`. */
	to: string;
	/** Set when 1.x wrote the part as `*brnXContent`: the template is now a part of its own. */
	portal: string | null;
	/** The helm parts that are the content of this template, as their names after `hlm`. */
	helm: readonly string[];
}

export interface Edit {
	start: number;
	end: number;
	text: string;
}

export interface BrainPartFinding {
	/** Offset of the place in the file. */
	start: number;
	found: string;
	/** What is the matter with the place, after its name. */
	what: string;
	why: string;
	/** The step for a person. The message puts it in backticks, so it holds none. */
	step: string;
	/** What the health check writes; empty when the step is for a person, or another finding holds the edits. */
	edits: Edit[];
}

const ACCEPT = 'run nx g @spartan-ng/cli:healthcheck and accept the change';
const NAMES = 'Brain names its parts as Base UI does in 2.0';

/** A place the health check rewrites. */
export const rewritten = (start: number, found: string, to: string, edits: Edit[]): BrainPartFinding => ({
	start,
	found,
	what: `becomes ${to}`,
	why: NAMES,
	step: ACCEPT,
	edits,
});

const popup = (library: string, name: string, helm: readonly string[] = []): BrainPart => ({
	library,
	name,
	from: `${name}Content`,
	to: `${name}Popup`,
	portal: `${name}Portal`,
	helm: [`${name}Content`, ...helm],
});
const panel = (library: string, name: string): BrainPart => ({
	library,
	name,
	from: `${name}Content`,
	to: `${name}Panel`,
	portal: null,
	helm: [],
});
const lazy = (library: string, name: string): BrainPart => ({
	...panel(library, name),
	from: `${name}ContentLazy`,
	to: `${name}PanelLazy`,
});

export const BRAIN_PARTS: readonly BrainPart[] = [
	popup('popover', 'Popover', ['AutocompleteContent', 'ComboboxContent', 'SelectContent']),
	popup('dialog', 'Dialog'),
	popup('alert-dialog', 'AlertDialog'),
	popup('sheet', 'Sheet'),
	popup('hover-card', 'HoverCard'),
	panel('accordion', 'Accordion'),
	lazy('accordion', 'Accordion'),
	panel('collapsible', 'Collapsible'),
	panel('tabs', 'Tabs'),
	lazy('tabs', 'Tabs'),
];

const kebabCase = (name: string) => name.replace(/(?!^)[A-Z]/g, '-$&').toLowerCase();
/** Whether an element is the helm content of an overlay, and not one that only has another helm directive. */
export const isHelmContent = (tag: TemplateTag, part: BrainPart) =>
	part.helm.some(
		(name) =>
			tag.name === `hlm-${kebabCase(name)}` ||
			tag.attributes.some((attribute) => attribute.name === `hlm${name}` && attribute.kind === 'plain'),
	);

/** The libraries whose 1.x brain content stood on the template of a popover, and that have a portal of their own in 2.0. */
const OWN_PORTALS = ['Combobox', 'Autocomplete', 'Select'];

const isOwnContent = (tag: TemplateTag, name: string) =>
	tag.attributes.some((attribute) => attribute.name === `brn${name}Content` && attribute.kind !== 'ref');

const OWN_ROOT = /^(?:brn|hlm)-?(?:combobox|autocomplete|select)(?:-?(?:multiple|search))?$/i;
/** Whether an element is the root of a combobox, an autocomplete or a select, which brings a popover of its own in 2.0. */
export const isOwnRoot = (tag: TemplateTag) =>
	OWN_ROOT.test(tag.name) || tag.attributes.some(({ name, kind }) => kind !== 'ref' && OWN_ROOT.test(name));

/** Whether an element carries the 1.x template of a popover: `*brnPopoverContent`, or an `ng-template` with it. */
export const isPopoverTemplate = (tag: TemplateTag) =>
	tag.attributes.some(
		({ name, kind }) =>
			name === 'brnPopoverContent' && (kind === 'star' || (tag.name === 'ng-template' && kind !== 'ref')),
	);

/** The tags of a text that do not stand in an HTML comment. An open mark in a string of TypeScript starts none. */
export function outsideComments(text: string, tags: readonly TemplateTag[]): TemplateTag[] {
	const comments = [...text.matchAll(/<!--[\s\S]*?-->/g)].map(({ 0: { length }, index }) => [index, index + length]);
	return tags.filter((tag) => !comments.some(([start, end]) => start < tag.start && tag.start < end));
}

/**
 * The 1.x popover templates of a text that hold the brain content of another library, on their element or inside it,
 * each with the name of that library. They must not get the portal and the popup of the popover. A content in a popover
 * template or a root further inside belongs to that one.
 */
export function ownPortalsIn(text: string, tags: readonly TemplateTag[]): ReadonlyMap<TemplateTag, string> {
	const popover = BRAIN_PARTS[0];
	const rangeOf = (tag: TemplateTag) => ({ tag, end: closeTagStart(text, tag) });
	const holds = ({ tag, end }: { tag: TemplateTag; end: number }, inner: TemplateTag) =>
		tag.start < inner.start && inner.start < end;
	const written = outsideComments(text, tags);
	const templates = written.filter(isPopoverTemplate).map(rangeOf);
	const roots = written.filter(isOwnRoot).map(rangeOf);
	const templateOf = (content: TemplateTag) => {
		if (isPopoverTemplate(content)) return content;
		const template = templates.filter((each) => holds(each, content)).at(-1)?.tag;
		// a popover around a whole combobox is a popover
		const isAround = roots.some(
			(root) => template !== undefined && template.start <= root.tag.start && holds(root, content),
		);
		return isAround ? undefined : template;
	};
	const found = new Map<TemplateTag, string>();
	for (const content of written) {
		const name = OWN_PORTALS.find((each) => isOwnContent(content, each));
		const template = name === undefined ? undefined : templateOf(content);
		if (name !== undefined && template !== undefined && !isHelmContent(template, popover)) found.set(template, name);
	}
	return found;
}
