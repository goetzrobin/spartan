import type { Tree } from '@nx/devkit';
import { visitFiles } from '../../utils/visit-files';

/** A root part that may be a pure wrapper: its element form and its attribute form. */
export interface RootPart {
	tag: string;
	attribute: string;
}

export const ROOT_PARTS: readonly RootPart[] = [
	{ tag: 'hlm-popover', attribute: 'hlmPopover' },
	{ tag: 'hlm-tooltip', attribute: 'hlmTooltip' },
	{ tag: 'hlm-hover-card', attribute: 'hlmHoverCard' },
	{ tag: 'hlm-dialog', attribute: 'hlmDialog' },
	{ tag: 'hlm-alert-dialog', attribute: 'hlmAlertDialog' },
	{ tag: 'hlm-sheet', attribute: 'hlmSheet' },
	{ tag: 'hlm-drawer', attribute: 'hlmDrawer' },
	{ tag: 'hlm-dropdown-menu', attribute: 'hlmDropdownMenu' },
	{ tag: 'hlm-context-menu', attribute: 'hlmContextMenu' },
];

/** Brain directives that only hold state and never touch their host node. */
const BRAIN_WRAPPERS = new Set([
	'BrnPopover',
	'BrnTooltip',
	'BrnHoverCard',
	'BrnDialog',
	'BrnAlertDialog',
	'BrnMenu',
	'BrnContextMenu',
]);

/**
 * Brain roots that inject ViewContainerRef in their constructor. On an ng-container the
 * container's anchor comment moves, so hydrating server-rendered children fails with NG0500.
 */
const VIEW_CONTAINER_ROOTS = new Set(['popover:BrnPopover']);

/** The brain entry points of the dialog roots that were components in spartan 1.x. */
const LEGACY_DIALOG_ENTRIES = new Set(['dialog', 'alert-dialog', 'sheet', 'drawer']);

/**
 * Brain roots that hydrate on an ng-container only from brain 2.0, which opens their content in the content
 * template's view container. Older brain injects ViewContainerRef on the root and hydration fails (NG0500).
 */
const BRAIN_2_ROOTS = new Set([
	'dialog:BrnDialog',
	'alert-dialog:BrnAlertDialog',
	'sheet:BrnSheet',
	'drawer:BrnDrawer',
]);

/** Helm overlay parts a root may pull in: they only hand the backdrop class to the brain root. */
const HELM_OVERLAYS = new Set(['HlmDialogOverlay', 'HlmAlertDialogOverlay', 'HlmSheetOverlay', 'HlmDrawerOverlay']);

const DIALOG_INPUTS = [
	'id',
	'state',
	'role',
	'hasBackdrop',
	'positionStrategy',
	'scrollStrategy',
	'restoreFocus',
	'closeOnOutsidePointerEvents',
	'attachTo',
	'attachPositions',
	'autoFocus',
	'disableClose',
	'aria-describedby',
	'aria-labelledby',
	'aria-label',
	'aria-modal',
	'closed',
	'stateChanged',
];

/**
 * What a brain root that a helm root extends declares, by `entry:Class`, base classes included. The spec
 * checks this table against the brain sources.
 */
export const BRAIN_INHERITED: Readonly<Record<string, readonly string[]>> = {
	'dialog:BrnDialog': DIALOG_INPUTS,
	'alert-dialog:BrnAlertDialog': DIALOG_INPUTS,
	'sheet:BrnSheet': [...DIALOG_INPUTS, 'side'],
	'drawer:BrnDrawer': [...DIALOG_INPUTS, 'direction'],
};

const POPOVER_EVENTS = ['openChange', 'openChangeDetails', 'openChangeComplete'];

/**
 * What a brain root exposes on its element through its own host directives, by `entry:Class`. Angular
 * flattens host directives, so these reach the helm root's element even when the helm root does not list
 * them. The spec checks this table against the brain sources.
 */
export const BRAIN_EXPOSED: Readonly<Record<string, readonly string[]>> = {
	'tooltip-next:BrnTooltip': [
		'open',
		'defaultOpen',
		'triggerId',
		'defaultTriggerId',
		'side',
		'align',
		'sideOffset',
		'alignOffset',
		'collisionPadding',
		'keepMounted',
		'scrollBehavior',
		'handle',
		'anchor',
	],
	'hover-card-next:BrnHoverCard': [
		'open',
		'defaultOpen',
		'triggerId',
		'defaultTriggerId',
		'side',
		'align',
		'sideOffset',
		'alignOffset',
		'collisionPadding',
		'sideCollision',
		'alignCollision',
		'keepMounted',
		'handle',
		'anchor',
		...POPOVER_EVENTS,
	],
	'dialog-next:BrnDialog': [
		'open',
		'defaultOpen',
		'triggerId',
		'defaultTriggerId',
		'modal',
		'keepMounted',
		'finalFocus',
		'handle',
		...POPOVER_EVENTS,
	],
	'alert-dialog-next:BrnAlertDialog': [
		'open',
		'defaultOpen',
		'triggerId',
		'defaultTriggerId',
		'keepMounted',
		'finalFocus',
		'handle',
		...POPOVER_EVENTS,
	],
	'menu-next:BrnMenu': [
		'open',
		'defaultOpen',
		'side',
		'align',
		'sideOffset',
		'alignOffset',
		'collisionPadding',
		'modal',
		'keepMounted',
		'finalFocus',
		'anchor',
		...POPOVER_EVENTS,
	],
	'context-menu-next:BrnContextMenu': [
		'open',
		'side',
		'align',
		'sideOffset',
		'alignOffset',
		'collisionPadding',
		'modal',
		'keepMounted',
		'finalFocus',
		...POPOVER_EVENTS,
	],
};

export interface RootDeclaration {
	part: RootPart;
	path: string;
	/** The folder of the helm entry point, for example `libs/ui/popover`. */
	entryDir: string;
	/** The entry point name, for example `popover` or `popover-next`. */
	entry: string;
	className: string;
	/** Names a template may bind on the root: inputs, outputs and their aliases. */
	bindings: ReadonlySet<string>;
	exportAs: ReadonlySet<string>;
	/**
	 * It extends a brain dialog root that was a component in spartan 1.x (dialog, alert-dialog, sheet, drawer),
	 * so a bare template ref on it read the component. On the 2.0 directive it reads the element, so the
	 * migration names the export of every bare ref.
	 */
	legacyDialog: boolean;
	/** It moves onto an ng-container only with @spartan-ng/brain 2.0 or later. */
	needsBrain2: boolean;
	/** Why the root cannot move onto an ng-container, or null when it can. */
	problem: string | null;
}

/** Finds the project's own declaration of every root part (helm is copied into the project). */
export function findRootDeclarations(tree: Tree): RootDeclaration[] {
	const declarations: RootDeclaration[] = [];
	visitFiles(tree, '.', (path) => {
		if (!path.endsWith('.ts') || path.endsWith('.spec.ts')) return;
		const text = tree.read(path, 'utf-8');
		if (!text || !ROOT_PARTS.some((part) => text.includes(part.tag))) return;
		for (const decorator of decoratorsOf(text)) {
			const selectors = stringProperty(decorator.metadata, 'selector')
				.split(',')
				.map((selector) => selector.trim());
			const part = ROOT_PARTS.find((candidate) => selectors.includes(candidate.tag));
			if (part === undefined) continue;
			declarations.push(declarationOf(text, path, part, selectors, decorator));
		}
	});
	return declarations;
}

export interface Decorator {
	kind: string;
	metadata: string;
	className: string;
	/** The class it extends, or an empty string. */
	base: string;
	body: string;
}

export function decoratorsOf(text: string): Decorator[] {
	const found: Decorator[] = [];
	for (const match of text.matchAll(/@(Component|Directive)\s*\(/g)) {
		const open = match.index + match[0].length - 1;
		const close = closingIndex(text, open);
		if (close === -1) continue;
		const rest = text.slice(close + 1);
		const name = /^\s*export\s+(?:abstract\s+)?class\s+(\w+)[^{]*/.exec(rest);
		if (name === null) continue;
		const bodyOpen = close + 1 + name[0].length;
		const bodyClose = closingIndex(text, bodyOpen);
		found.push({
			kind: match[1],
			metadata: text.slice(open + 1, close),
			className: name[1],
			base: /\bextends\s+(\w+)/.exec(name[0])?.[1] ?? '',
			body: bodyClose === -1 ? '' : text.slice(bodyOpen, bodyClose + 1),
		});
	}
	return found;
}

/** The index of the bracket that closes the one at `open`, skipping string literals. */
function closingIndex(text: string, open: number): number {
	const pairs: Record<string, string> = { '(': ')', '{': '}', '[': ']' };
	const stack: string[] = [];
	for (let index = open; index < text.length; index++) {
		const char = text[index];
		if (char === "'" || char === '"' || char === '`') {
			index = text.indexOf(char, index + 1);
			if (index === -1) return -1;
			continue;
		}
		if (pairs[char] !== undefined) stack.push(pairs[char]);
		else if (char === stack[stack.length - 1]) {
			stack.pop();
			if (stack.length === 0) return index;
		}
	}
	return -1;
}

function stringProperty(metadata: string, key: string): string {
	return new RegExp(`\\b${key}\\s*:\\s*(['"\`])([^'"\`]*)\\1`).exec(metadata)?.[2] ?? '';
}

/** The text of `key: [ ... ]` or `key: { ... }` in the metadata, or an empty string. */
function bracketedProperty(metadata: string, key: string): string {
	const match = new RegExp(`\\b${key}\\s*:\\s*([[{])`).exec(metadata);
	if (match === null) return '';
	const open = match.index + match[0].length - 1;
	const close = closingIndex(metadata, open);
	return close === -1 ? '' : metadata.slice(open, close + 1);
}

function stringsIn(text: string): string[] {
	return [...text.matchAll(/(['"`])([^'"`]*)\1/g)].map((match) => match[2]);
}

/** The names a `hostDirectives` array exposes: the public side of each `inputs` / `outputs` entry. */
export function exposedBy(hostDirectives: string): string[] {
	const names: string[] = [];
	for (const list of hostDirectives.matchAll(/\b(?:inputs|outputs)\s*:\s*\[([^\]]*)\]/g)) {
		for (const name of stringsIn(list[1])) names.push(name.split(':').pop()?.trim() ?? name);
	}
	return names;
}

export function hostDirectivesOf(metadata: string): string {
	return bracketedProperty(metadata, 'hostDirectives');
}

function brainEntryOf(text: string, className: string): string | null {
	for (const match of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]@spartan-ng\/brain\/([^'"]+)['"]/g)) {
		if (match[1].split(',').some((name) => name.trim() === className)) return match[2];
	}
	return null;
}

function declarationOf(
	text: string,
	path: string,
	part: RootPart,
	selectors: string[],
	decorator: Decorator,
): RootDeclaration {
	const entryDir = path.includes('/src/')
		? path.slice(0, path.lastIndexOf('/src/'))
		: path.slice(0, path.lastIndexOf('/'));
	const hostDirectives = hostDirectivesOf(decorator.metadata);
	const host = bracketedProperty(decorator.metadata, 'host');
	const bindings = new Set<string>([
		...exposedBy(hostDirectives),
		...exposedBy(decorator.metadata.replace(hostDirectives, '')),
	]);
	for (const name of pulledBy(hostDirectives)) {
		for (const exposed of BRAIN_EXPOSED[`${brainEntryOf(text, name)}:${name}`] ?? []) bindings.add(exposed);
	}
	for (const exposed of BRAIN_INHERITED[`${brainEntryOf(text, decorator.base)}:${decorator.base}`] ?? []) {
		bindings.add(exposed);
	}
	for (const name of membersOf(decorator.body)) bindings.add(name);
	const exportAs = new Set(
		stringProperty(decorator.metadata, 'exportAs')
			.split(',')
			.map((name) => name.trim())
			.filter((name) => name !== ''),
	);
	return {
		part,
		path,
		entryDir,
		entry: entryDir.slice(entryDir.lastIndexOf('/') + 1),
		className: decorator.className,
		bindings,
		exportAs,
		legacyDialog: LEGACY_DIALOG_ENTRIES.has(brainEntryOf(text, decorator.base) ?? ''),
		needsBrain2: [...pulledBy(hostDirectives), decorator.base].some((name) =>
			BRAIN_2_ROOTS.has(`${brainEntryOf(text, name)}:${name}`),
		),
		problem: problemOf(text, part, selectors, decorator, hostDirectives, host),
	};
}

/** The names a class body declares with input(), output() or model(), aliases applied. */
export function membersOf(body: string): string[] {
	const names: string[] = [];
	for (const member of body.matchAll(
		/(\w+)\s*=\s*(input|output|model)\b(?:\.required)?\s*(?:<[^;]*?>)?\s*\(([^;]*)\)/g,
	)) {
		const alias = /\balias\s*:\s*['"]([^'"]+)['"]/.exec(member[3])?.[1] ?? member[1];
		names.push(alias);
		if (member[2] === 'model') names.push(`${alias}Change`);
	}
	return names;
}

/** The classes a `hostDirectives` array pulls in. */
function pulledBy(hostDirectives: string): string[] {
	return [...hostDirectives.matchAll(/\bdirective\s*:\s*(\w+)|[[,]\s*(\w+)\s*(?=[,\]])/g)]
		.map((match) => match[1] ?? match[2])
		.filter((name): name is string => name !== undefined);
}

function problemOf(
	text: string,
	part: RootPart,
	selectors: string[],
	decorator: Decorator,
	hostDirectives: string,
	host: string,
): string | null {
	const where = decorator.className;
	if (decorator.kind === 'Component') {
		return `${where} is a @Component, which always renders its own element`;
	}
	if (!selectors.includes(`[${part.attribute}]`)) {
		return `${where} has no [${part.attribute}] selector; regenerate it with the ui generator`;
	}
	const hostKeys = [...host.matchAll(/(['"]?)([^'"\s:,{}]+)\1\s*:/g)].map((match) => match[2]);
	const binding = hostKeys.find(
		(key) => key.startsWith('[') || key.startsWith('(') || key === 'class' || key === 'style',
	);
	if (binding !== undefined) {
		return `${where} binds ${binding} on its host, which needs an element`;
	}
	if (/\b(?:classes|brnClasses)\s*\(/.test(decorator.body)) {
		return `${where} styles its own element with classes()`;
	}
	if (/\bElementRef\b|\bRenderer2\b|@HostBinding|@HostListener/.test(decorator.body)) {
		return `${where} uses its host element (ElementRef, Renderer2 or host decorators)`;
	}
	const pulled = pulledBy(hostDirectives).filter((name) => !HELM_OVERLAYS.has(name));
	const brainBase = BRAIN_INHERITED[`${brainEntryOf(text, decorator.base)}:${decorator.base}`] !== undefined;
	const hydrating = [...pulled, decorator.base].find((name) =>
		VIEW_CONTAINER_ROOTS.has(`${brainEntryOf(text, name)}:${name}`),
	);
	if (hydrating !== undefined) {
		return `${where} pulls in ${hydrating}, which injects ViewContainerRef; on an ng-container server-side hydration fails (NG0500)`;
	}
	const unknown = pulled.find((name) => !BRAIN_WRAPPERS.has(name));
	if (unknown !== undefined) {
		return `${where} pulls in ${unknown} as a host directive, which may need an element`;
	}
	if ((pulled.length === 0 && !brainBase) || !/from\s+['"]@spartan-ng\/brain\//.test(text)) {
		return `${where} hosts no spartan brain root`;
	}
	return null;
}
