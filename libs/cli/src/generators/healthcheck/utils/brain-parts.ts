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
const OWN_PORTALS = ['Combobox', 'Autocomplete'];

/** The library of a 1.x brain content on the template of `part` that must not get the parts of the popover, or null. */
export const ownPortalOf = (tag: TemplateTag, part: BrainPart): string | null => {
	if (part.library !== 'popover' || isHelmContent(tag, part)) return null;
	const isContentOf = (name: string) =>
		tag.attributes.some((attribute) => attribute.name === `brn${name}Content` && attribute.kind !== 'ref');
	return OWN_PORTALS.find(isContentOf) ?? null;
};
