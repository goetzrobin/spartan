import { lineOf } from '../utils/template-tags';

/** The 1.x input of the tabs root that sets the activation mode. 2.0 does not have it. */
export const TABS_MODE_INPUT = 'activationMode';
/** The 2.0 input of the tabs list that selects a tab on focus. */
export const TABS_FOCUS_INPUT = 'activateOnFocus';

/** A part of the tabs: its own classes, and the input that says whether focus selects. */
export interface TabsPart {
	classes: string[];
	input: string;
}

export const TABS_ROOT: TabsPart = { classes: ['BrnTabs', 'HlmTabs'], input: TABS_MODE_INPUT };
export const TABS_LIST: TabsPart = {
	classes: ['BrnTabsList', 'HlmTabsList', 'BrnTabsPaginatedList', 'HlmTabsPaginatedList'],
	input: TABS_FOCUS_INPUT,
};
const PART_CLASSES = [...TABS_ROOT.classes, ...TABS_LIST.classes];

/** A component or directive that applies a part of the tabs (or another wrapper) through `hostDirectives`. */
export interface TabsWrapper {
	file: string;
	line: number;
	/** The class of the wrapper, or null when the decorator is not followed by one. */
	className: string | null;
	/** The class in `hostDirectives` that makes it a wrapper. */
	hosts: string;
	/** The name `hostDirectives` exposes each input of that class under, by the input's own name. */
	exposed: Record<string, string>;
	/** The element names and the attribute names of the wrapper's selector. */
	tags: string[];
	attributes: string[];
}

const OPENING = '([{';
const CLOSING = ')]}';

function closingOf(text: string, open: number): number {
	let depth = 0;
	for (let index = open; index < text.length; index++) {
		const char = text[index];
		if (char === "'" || char === '"' || char === '`') {
			const end = text.indexOf(char, index + 1);
			if (end === -1) return -1;
			index = end;
		} else if (OPENING.includes(char)) depth++;
		else if (CLOSING.includes(char) && --depth === 0) return index;
	}
	return -1;
}

function topLevel(text: string): string[] {
	const parts: string[] = [];
	let start = 0;
	for (let index = 0; index < text.length; index++) {
		if (OPENING.includes(text[index])) index = Math.max(index, closingOf(text, index));
		else if (text[index] === ',') {
			parts.push(text.slice(start, index));
			start = index + 1;
		}
	}
	return [...parts, text.slice(start)].map((part) => part.trim()).filter((part) => part !== '');
}

function exposedInputs(entry: string): Record<string, string> {
	const inputs = /\binputs\s*:\s*\[/.exec(entry);
	if (!inputs) return {};
	const open = inputs.index + inputs[0].length - 1;
	const names = entry.slice(open + 1, closingOf(entry, open)).matchAll(/(['"`])([^'"`]*)\1/g);
	return Object.fromEntries(
		[...names].map(([, , written]) => {
			const [name, alias] = written.split(':').map((part) => part.trim());
			return [name, alias ?? name];
		}),
	);
}

function selectorParts(selector: string): Pick<TabsWrapper, 'tags' | 'attributes'> {
	const tags: string[] = [];
	const attributes: string[] = [];
	for (const part of selector.split(',').map((candidate) => candidate.trim())) {
		const attribute = /\[([\w-]+)\]/.exec(part);
		const tag = /^[a-z][\w-]*$/i.exec(part);
		if (attribute) attributes.push(attribute[1]);
		else if (tag) tags.push(tag[0].toLowerCase());
	}
	return { tags, attributes };
}

function importedFrom(text: string, name: string): string | null {
	const found = new RegExp(`import\\s*(?:type\\s*)?\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from\\s*['"]([^'"]+)['"]`).exec(
		text,
	);
	return found ? found[1] : null;
}

/**
 * Lists the decorators of a TypeScript file whose `hostDirectives` name one of `classes`, as a bare
 * class or as `{ directive: X, inputs: [...] }`. A class of the tabs counts only when the file imports
 * it, and before 2.0 only from a `tabs-next` entry point (`nextOnly`). It reads text, not types.
 */
export function findTabsWrappers(file: string, text: string, classes: string[], nextOnly: boolean): TabsWrapper[] {
	const wrappers: TabsWrapper[] = [];
	for (const decorator of text.matchAll(/@(?:Component|Directive)\s*\(/g)) {
		const open = decorator.index + decorator[0].length - 1;
		const close = closingOf(text, open);
		if (close === -1) continue;
		const body = text.slice(open, close);
		const host = /\bhostDirectives\s*:\s*\[/.exec(body);
		const selector = /\bselector\s*:\s*(['"`])([^'"`]*)\1/.exec(body);
		if (!host || !selector) continue;
		const arrayOpen = host.index + host[0].length - 1;
		const entries = topLevel(body.slice(arrayOpen + 1, closingOf(body, arrayOpen)));
		for (const entry of entries) {
			const hosts = /^\w+$/.exec(entry)?.[0] ?? /\bdirective\s*:\s*(\w+)/.exec(entry)?.[1];
			if (!hosts || !classes.includes(hosts)) continue;
			if (PART_CLASSES.includes(hosts)) {
				const from = importedFrom(text, hosts);
				if (from === null || (nextOnly && !from.endsWith('tabs-next'))) continue;
			}
			wrappers.push({
				file,
				line: lineOf(text, open + host.index),
				className:
					/^\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+(\w+)/.exec(text.slice(close + 1))?.[1] ?? null,
				hosts,
				exposed: exposedInputs(entry),
				...selectorParts(selector[2]),
			});
		}
	}
	return wrappers;
}

/** A selector of a wrapper, with the name its usages set the input of the part by; null when it exposes none. */
export interface TabsWrapperPart {
	wrapper: TabsWrapper;
	input: string | null;
}

/**
 * Resolves, for every wrapper, the input name its usages can set the input of the part by. A wrapper
 * of a wrapper is followed as far as the class names lead, each alias on the way included.
 */
export function resolveTabsWrappers(
	sources: { file: string; text: string }[],
	part: TabsPart,
	nextOnly: boolean,
): TabsWrapperPart[] {
	const inputs = new Map<string, string | null>(part.classes.map((name) => [name, part.input]));
	const parts = new Map<string, TabsWrapperPart>();
	for (let round = 0, grew = true; grew && round < 8; round++) {
		grew = false;
		for (const { file, text } of sources) {
			for (const wrapper of findTabsWrappers(file, text, [...inputs.keys()], nextOnly)) {
				const key = `${wrapper.file}:${wrapper.line}:${wrapper.hosts}`;
				const inner = inputs.get(wrapper.hosts) ?? null;
				const input = inner === null ? null : (wrapper.exposed[inner] ?? null);
				if (parts.get(key)?.input === input && parts.has(key)) continue;
				parts.set(key, { wrapper, input });
				if (wrapper.className !== null) inputs.set(wrapper.className, input);
				grew = true;
			}
		}
	}
	return [...parts.values()];
}
