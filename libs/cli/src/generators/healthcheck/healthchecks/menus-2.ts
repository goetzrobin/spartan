import type { Tree } from '@nx/devkit';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import contextMenuMap from '../migrations/context-menu-1x.json';
import dropdownMenuMap from '../migrations/dropdown-menu-1x.json';
import menubarMap from '../migrations/menubar-1x.json';
import { decoratedClasses, ownerOf } from '../utils/component-parts';
import { importsMenuParts, MENU_PARTS, type MenuRewrite, menuRewrite } from '../utils/menu-rewrite';
import {
	applyEdits,
	closeTagStart,
	dataStateVariants,
	describeFinding,
	hasAttribute,
	insideForm,
	type MigrationFinding,
	type MigrationRow,
	openTagEnd,
	rowsById,
	skipReason,
	visitMigratable,
} from '../utils/overlay-migration';
import { componentOf } from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateAttribute, type TemplateTag } from '../utils/template-tags';
import { templateTextsOf } from '../utils/template-text';
import { elementsOf } from '../utils/template-tree';
import { helmHasParts, updateHelmCopies } from './helm-copies';

export type MenuComponent = 'context-menu' | 'dropdown-menu' | 'menubar';

interface Menu {
	rows: ReadonlyMap<string, MigrationRow>;
	mentions: RegExp;
	trigger: string;
	outputs: { opened: string; closed: string };
	config: string;
	/** The names of `data-slot` that the menu does not have in 2.0, as a regular expression. */
	slots: string;
}

const MENUS: Record<MenuComponent, Menu> = {
	'context-menu': {
		rows: rowsById(contextMenuMap),
		mentions: /context-?menu/i,
		trigger: 'hlmContextMenuTrigger',
		outputs: { opened: 'hlmContextMenuOpened', closed: 'hlmContextMenuClosed' },
		config: 'HlmContextMenuConfig',
		slots: 'dropdown-menu[\\w-]*',
	},
	'dropdown-menu': {
		rows: rowsById(dropdownMenuMap),
		mentions: /dropdown-?menu/i,
		trigger: 'hlmDropdownMenuTrigger',
		outputs: { opened: 'hlmDropdownMenuOpened', closed: 'hlmDropdownMenuClosed' },
		config: 'HlmDropdownMenuConfig',
		slots: 'dropdown-menu(?:-sub)?',
	},
	menubar: {
		rows: rowsById(menubarMap),
		mentions: /menubar/i,
		trigger: 'hlmMenubarTrigger',
		outputs: { opened: 'hlmDropdownMenuOpened', closed: 'hlmDropdownMenuClosed' },
		config: 'HlmMenubarConfig',
		slots: 'dropdown-menu[\\w-]*',
	},
};

/** The 1.x parts of a menu. The three menus had the same parts. */
const PARTS: Record<string, string[]> = {
	'part-content': ['hlmDropdownMenu', 'hlm-dropdown-menu'],
	'part-sub-content': ['hlmDropdownMenuSub', 'hlm-dropdown-menu-sub'],
	'part-sub-trigger': ['hlmDropdownMenuSubTrigger'],
	'part-item': ['hlmDropdownMenuItem', 'hlm-dropdown-menu-item'],
	'part-checkbox': ['hlmDropdownMenuCheckbox', 'hlmDropdownMenuCheckboxItem'],
	'part-checkbox-indicator': ['hlm-dropdown-menu-checkbox-indicator'],
	'part-radio': ['hlmDropdownMenuRadio'],
	'part-radio-indicator': ['hlm-dropdown-menu-radio-indicator'],
	'part-sub-indicator': ['hlm-dropdown-menu-item-sub-indicator'],
	'part-group': ['hlmDropdownMenuGroup', 'hlm-dropdown-menu-group'],
	'part-label': ['hlmDropdownMenuLabel', 'hlm-dropdown-menu-label'],
	'part-separator': ['hlmDropdownMenuSeparator', 'hlm-dropdown-menu-separator'],
	'part-shortcut': ['hlmDropdownMenuShortcut', 'hlm-dropdown-menu-shortcut'],
};
const SUB_TRIGGER = 'hlmDropdownMenuSubTrigger';
/** The tags of a 1.x list. 2.0 has no such tag. The attributes are the roots of 2.0, so they say nothing alone. */
const LIST_TAGS = ['hlm-dropdown-menu', 'hlm-dropdown-menu-sub'];

/** What gives a label a group to name, in 1.x and in 2.0. */
const GROUPS = /^(?:hlm-?(?:dropdown-?menu|context-?menu|menubar)-?(?:radio-?)?group|brnMenu(?:Radio)?Group)$/i;

const LABEL = /^hlm-?(?:dropdown-?menu|context-?menu|menubar)-?label$/i;
/** What a label can stand in: a list of 1.x, or a content of 2.0 in `CONTENTS`. */
const LISTS_OF_1X = /^hlm-?dropdown-?menu(?:-?sub)?$/i;
const CONTENTS: Record<MenuComponent, RegExp> = {
	'context-menu': /^hlm-?context-?menu-?(?:sub-?)?content$/i,
	'dropdown-menu': /^hlm-?dropdown-?menu-?(?:sub-?)?content$/i,
	menubar: /^hlm-?menubar-?(?:sub-?)?content$/i,
};

/** The inputs and outputs of the parts that change, by the row of the part. */
const CHECK_MEMBERS = { triggered: 'item-triggered', keepOpen: 'check-keep-open' };
const PART_MEMBERS: Record<string, Record<string, string>> = {
	'part-content': { sideOffset: 'content-side-offset' },
	'part-sub-trigger': {
		side: 'submenu-position',
		align: 'submenu-position',
		hlmDropdownMenuTriggerData: 'sub-trigger-data',
		hlmDropdownMenuSubOpened: 'sub-opened',
		hlmDropdownMenuSubClosed: 'sub-closed',
	},
	'part-item': { triggered: 'item-triggered' },
	'part-checkbox': { ...CHECK_MEMBERS, checked: 'check-checked' },
	'part-radio': CHECK_MEMBERS,
};

/** The classes of the 1.x dropdown menu that 2.0 does not have. */
const CLASSES: Record<string, string> = {
	HlmDropdownMenuCheckbox: 'sym-checkbox',
	HlmDropdownMenuCheckboxIndicator: 'sym-checkbox-indicator',
	HlmDropdownMenuRadio: 'sym-radio',
	HlmDropdownMenuRadioIndicator: 'sym-radio-indicator',
	HlmDropdownMenuItemSubIndicator: 'sym-sub-indicator',
	HlmDropdownMenuFocusOnHover: 'sym-internal',
	HlmDropdownMenuCheckboxCdk: 'sym-internal',
	HlmDropdownMenuRadioCdk: 'sym-internal',
};

/** The ids of the map rows this health check looks for. A menu without a row, or with a `nothing` row, skips it. */
export const MENU_ROWS_COVERED: string[] = [
	...Object.keys(PARTS),
	...Object.values(PART_MEMBERS).flatMap((members) => Object.values(members)),
	...Object.values(CLASSES),
	'trigger-template',
	'trigger-data',
	'trigger-side',
	'trigger-align',
	'root-opened',
	'root-closed',
	'attr-data-state',
	'attr-data-slot',
	'sym-inject-config',
	'sym-config-type',
	'form-isolation',
	'label-group',
];

const WHICH_MENU =
	'Find the trigger that opens this list: this file does not say if it is a dropdown menu, a context menu or a menubar.';
const PORTALS = '*hlmDropdownMenuPortal, *hlmContextMenuPortal or *hlmMenubarPortal';
const OTHER_PARTS =
	'Each part inside takes the name of that menu too: hlmDropdownMenuItem stays, or becomes hlmContextMenuItem or hlmMenubarItem.';
/** Where a list goes that stands apart from its trigger. */
const LIST_STEPS: Record<string, string> = {
	'part-content': `${WHICH_MENU} Put the list inside the portal of that menu: ${PORTALS}. A component with only the list can stay: write the portal on its element, as in <my-list *hlmDropdownMenuPortal />. ${OTHER_PARTS} Delete the sideOffset of the content, see content-side-offset.`,
	'part-sub-content': `${WHICH_MENU} Put the list inside the portal of that submenu, beside its trigger: ${PORTALS}. ${OTHER_PARTS}`,
};

/** The menus that can open a list, in the order in which a message names them. */
const LIST_MENUS = ['dropdown-menu', 'context-menu', 'menubar'] as const;

/**
 * The rows for a list whose file does not say which menu opens it. They are the rows of the dropdown menu, with the
 * names of all three menus, so the list is reported one time and not once for each menu.
 */
export const MENU_LIST_ROWS: ReadonlyMap<string, MigrationRow> = new Map(
	[...MENUS['dropdown-menu'].rows].map(([id, row]) => {
		const inEachMenu = LIST_MENUS.flatMap((menu) => MENUS[menu].rows.get(id) ?? []);
		return [id, { ...row, to: eitherOf(inEachMenu.flatMap(({ to }) => to ?? [])), step: listStep(row, inEachMenu) }];
	}),
);

function eitherOf(names: string[]): string | null {
	const different = [...new Set(names)];
	const last = different.pop();
	if (last === undefined) return null;
	return different.length === 0 ? last : `${different.join(', ')} or ${last}`;
}

function listStep({ id, step }: MigrationRow, inEachMenu: MigrationRow[]): string | undefined {
	if (LIST_STEPS[id]) return LIST_STEPS[id];
	if (inEachMenu.every((row) => row.step === step)) return step;
	return `${step} In a context menu or a menubar, use the names of that menu.`;
}

interface Use {
	row: string;
	offset: number;
	found: string;
	edits?: MenuRewrite['edits'];
}

/** The rows that a rewrite of the menu they are in has done. */
const DONE_BY_REWRITE = [
	'trigger-template',
	'trigger-side',
	'trigger-align',
	'part-content',
	'content-side-offset',
	'item-triggered',
	'form-isolation',
	'label-group',
];

/**
 * The dropdown menus of a file that the health check can rewrite. `component` is the code of the template, or null when
 * the helm of the workspace has no menu of 2.0.
 */
export function rewritableMenus(text: string, file: string, component: string | null): MenuRewrite[] {
	if (component === null || !text.includes(MENUS['dropdown-menu'].trigger)) return [];
	const isCode = file.endsWith('.ts');
	const inline = isCode ? decoratedClasses(text) : [];
	const owner = isCode ? null : ownerOf(component, file);
	// the code around the templates, which say the names themselves
	const code = inline.reduce(
		(rest, { template }) => (template === null ? rest : rest.replace(text.slice(template.start, template.end), '')),
		component,
	);
	return templateTextsOf(file, text).flatMap((template) => {
		const elements = elementsOf(template);
		return elements.flatMap((element) => {
			const { start } = element.tag;
			const own =
				owner ??
				inline.find((each) => each.template !== null && each.template.start <= start && start < each.template.end);
			if (!importsMenuParts(own) || (isCode && own?.hasOpaqueTemplate)) return [];
			return menuRewrite(template, element, elements, code) ?? [];
		});
	});
}

/**
 * Lists what changes in a dropdown menu, context menu or menubar of 1.x. A 1.x menu is a template, and its content
 * moves into the menu as one structure. The health check does that for the menus in `rewrites`; a person does the rest.
 */
export function findMenuMigrations(
	component: MenuComponent,
	text: string,
	rewrites: readonly MenuRewrite[] = [],
): MigrationFinding[] {
	const menu = MENUS[component];
	const tags = scanTemplateTags(text);
	const triggers = tags.filter((tag) => hasAttribute(tag, menu.trigger));
	const templates = menuTemplates(menu, text, tags, triggers);
	const inContents = tags
		.filter((tag) => isNamed(tag, CONTENTS[component]))
		.flatMap((content) => tagsInside(text, tags, content));
	const uses = [
		...triggers.flatMap((tag) => triggerUses(menu, text, tag)),
		...templates.flatMap((parts) => counted(parts.flatMap(partUses))),
		...lonelyLabels(text, tags, templates.flat(), LISTS_OF_1X),
		...lonelyLabels(text, tags, inContents, CONTENTS[component]),
		...symbolUses(menu, text),
	];
	if (triggers.length > 0) {
		for (const use of text.matchAll(new RegExp(`\\[data-slot[~|^$*]?=["']?${menu.slots}["']?\\]`, 'g'))) {
			uses.push({ row: 'attr-data-slot', offset: use.index, found: use[0] });
		}
	}
	const rewriteOf = (offset: number) => rewrites.find(({ start, end }) => start <= offset && offset < end);
	const left = uses.filter(
		({ row, offset }) =>
			row === 'trigger-template' || !DONE_BY_REWRITE.includes(row) || rewriteOf(offset) === undefined,
	);
	return findingsOf(
		menu.rows,
		text,
		left.map((each) => (each.row === 'trigger-template' ? { ...each, edits: rewriteOf(each.offset)?.edits } : each)),
	);
}

/**
 * Lists the 1.x menu lists that no trigger of the same file opens, for example a list in a component of its own.
 * The rows of these findings are in `MENU_LIST_ROWS`.
 */
export function findMenuListsAlone(text: string): MigrationFinding[] {
	const tags = scanTemplateTags(text);
	const opened = Object.values(MENUS).flatMap((menu) =>
		menuTemplates(
			menu,
			text,
			tags,
			tags.filter((tag) => hasAttribute(tag, menu.trigger)),
		).flat(),
	);
	const reported = new Set(opened);
	const uses: Use[] = [];
	for (const list of tags) {
		if (!LIST_TAGS.includes(list.name) || reported.has(list)) continue;
		const parts = [list, ...tagsInside(text, tags, list)].filter((tag) => !reported.has(tag));
		for (const part of parts) reported.add(part);
		uses.push(...counted(parts.flatMap(partUses)), ...lonelyLabels(text, tags, parts, LISTS_OF_1X));
	}
	return findingsOf(MENU_LIST_ROWS, text, uses);
}

function findingsOf(rows: ReadonlyMap<string, MigrationRow>, text: string, uses: Use[]): MigrationFinding[] {
	return uses
		.filter(({ row }) => !['nothing', 'notice', undefined].includes(rows.get(row)?.by))
		.sort((a, b) => a.offset - b.offset)
		.map(({ row, offset, found, edits }) => ({ row, line: lineOf(text, offset), found, edits }));
}

function tagsInside(text: string, tags: TemplateTag[], parent: TemplateTag): TemplateTag[] {
	const start = openTagEnd(text, parent);
	const end = closeTagStart(text, parent);
	return tags.filter((tag) => tag.start > start && tag.start < end);
}

function triggerUses(menu: Menu, text: string, tag: TemplateTag): Use[] {
	const rows: Record<string, string> = {
		[menu.trigger]: 'trigger-template',
		[`${menu.trigger}Data`]: 'trigger-data',
		[menu.outputs.opened]: 'root-opened',
		[menu.outputs.closed]: 'root-closed',
		side: 'trigger-side',
		align: 'trigger-align',
	};
	const uses = tag.attributes
		.filter(({ name, kind, value }) => rows[name] && kind !== 'ref' && (name !== menu.trigger || value))
		.map((attribute) => use(rows[attribute.name], attribute));
	if (uses.some(({ row }) => row === 'trigger-template') && insideForm(text, tag.start)) {
		uses.push({ row: 'form-isolation', offset: tag.start, found: `${menu.trigger} inside a <form>` });
	}
	return uses;
}

/** The tags of each template that a trigger of the menu opens, and of the templates of its submenus. */
function menuTemplates(menu: Menu, text: string, tags: TemplateTag[], triggers: TemplateTag[]): TemplateTag[][] {
	const opened = (tag: TemplateTag, trigger: string) =>
		tag.attributes
			.filter(({ name }) => name === trigger)
			.flatMap(({ value }) => nearestTemplate(tags, tag, value ?? '') ?? []);
	const templates = new Set(triggers.flatMap((tag) => opened(tag, menu.trigger)));
	const contents: TemplateTag[][] = [];
	// A Set visits the templates that are added while it is read, so this follows submenus of submenus.
	for (const template of templates) {
		const parts = tagsInside(text, tags, template);
		contents.push(parts);
		for (const submenu of parts.flatMap((part) => opened(part, SUB_TRIGGER))) templates.add(submenu);
	}
	return contents;
}

/** Two components in one file can give a template the same name. A trigger opens the one that is nearest to it. */
function nearestTemplate(tags: TemplateTag[], trigger: TemplateTag, name: string): TemplateTag | undefined {
	const distance = ({ start }: TemplateTag) => Math.abs(start - trigger.start);
	return tags
		.filter(
			(tag) => tag.name === 'ng-template' && tag.attributes.some((ref) => ref.kind === 'ref' && ref.name === name),
		)
		.sort((a, b) => distance(a) - distance(b))
		.at(0);
}

function partUses(tag: TemplateTag): Use[] {
	const uses: Use[] = [];
	for (const [row, names] of Object.entries(PARTS)) {
		const attribute = tag.attributes.find(({ name }) => names.includes(name));
		if (attribute) uses.push({ row, offset: attribute.start, found: attribute.name });
		else if (names.includes(tag.name)) uses.push({ row, offset: tag.start, found: tag.name });
	}
	const members = Object.assign({}, ...uses.map(({ row }) => PART_MEMBERS[row])) as Record<string, string>;
	const isPart = uses.length > 0;
	const isSubTrigger = hasAttribute(tag, SUB_TRIGGER);
	for (const attribute of tag.attributes) {
		const { name, kind, value } = attribute;
		if (members[name]) uses.push(use(members[name], attribute));
		if (isPart && name === 'class' && kind === 'plain' && value) {
			for (const [offset, found] of dataStateVariants(attribute, value, isSubTrigger)) {
				uses.push({ row: 'attr-data-state', offset, found });
			}
		}
	}
	return uses;
}

const isNamed = (tag: TemplateTag, name: RegExp) =>
	name.test(tag.name) || tag.attributes.some(({ name: own, kind }) => kind !== 'ref' && name.test(own));

/**
 * The labels among the parts with no group around them, whose nearest list has the name `list`: so a label in a menu in
 * another one is reported one time. A component around a label does not count: the label sees no group of its template.
 */
function lonelyLabels(text: string, tags: TemplateTag[], parts: TemplateTag[], list: RegExp): Use[] {
	const labels = parts.filter((tag, index) => isNamed(tag, LABEL) && parts.indexOf(tag) === index);
	if (labels.length === 0) return [];
	const groups = tags.filter((tag) => isNamed(tag, GROUPS));
	const grouped = new Set(groups.flatMap((group) => [group, ...tagsInside(text, tags, group)]));
	const lists = tags
		// the root of a 2.0 menu has the name of a list of 1.x
		.filter(({ name }) => name !== 'ng-container')
		.filter((tag) => [LISTS_OF_1X, ...Object.values(CONTENTS)].some((name) => isNamed(tag, name)))
		.map((tag) => ({ tag, inside: new Set(tagsInside(text, tags, tag)) }));
	return labels
		.filter((label) => {
			const nearest = lists.filter(({ inside }) => inside.has(label)).at(-1);
			return nearest !== undefined && isNamed(nearest.tag, list) && !grouped.has(label);
		})
		.map((tag) => ({ row: 'label-group', offset: tag.start, found: `${nameOf(tag, LABEL)} without a group` }));
}

const nameOf = (tag: TemplateTag, part: RegExp) => tag.attributes.find(({ name }) => part.test(name))?.name ?? tag.name;

/** One use for each row, at the first place, with the number of places. */
function counted(uses: Use[]): Use[] {
	return [...new Set(uses.map(({ row }) => row))].map((row) => {
		const same = uses.filter((other) => other.row === row);
		return same.length === 1 ? same[0] : { ...same[0], found: `${same[0].found} (${same.length} times)` };
	});
}

function symbolUses({ config }: Menu, text: string): Use[] {
	const first = (row: string, name: string): Use[] => {
		const match = new RegExp(`(?<![\\w$])${name}(?![\\w$])`).exec(text);
		return match ? [{ row, offset: match.index, found: name }] : [];
	};
	const readsKey = /\.(?:align|side)\b(?!\s*(?:\?\?|\|\||[=:(]))/.test(text);
	return [
		...first('sym-inject-config', `inject${config}`),
		...(readsKey ? first('sym-config-type', config) : []),
		...Object.entries(CLASSES).flatMap(([name, row]) => first(row, name)),
	];
}

const use = (row: string, attribute: TemplateAttribute): Use => ({
	row,
	offset: attribute.start,
	found: attribute.raw,
});

/** Whether the helm of the workspace has the menu of 2.0, or gets it with the fix. */
const hasMenuParts = (tree: Tree, importAlias: string) =>
	helmHasParts(tree, importAlias, 'dropdown-menu', 'HlmDropdownMenuImports', MENU_PARTS, () => false);

export const menus2Healthcheck: Healthcheck = {
	name: 'Menus 2.0',
	async detect(tree, failure, skip, { importAlias }) {
		const reason = skipReason(tree);
		if (reason) return skip(reason);
		const hasParts = await hasMenuParts(tree, importAlias);

		const checks = [
			...(['context-menu', 'dropdown-menu', 'menubar'] as const).map((component) => ({
				...MENUS[component],
				find: (text: string, file: string) =>
					findMenuMigrations(
						component,
						text,
						component === 'dropdown-menu' ? rewritableMenus(text, file, hasParts ? componentOf(tree, file) : null) : [],
					),
			})),
			{ rows: MENU_LIST_ROWS, mentions: MENUS['dropdown-menu'].mentions, find: findMenuListsAlone },
		];
		for (const { rows, mentions, find } of checks) {
			visitMigratable(tree, mentions, (file, contents) => {
				for (const finding of find(contents, file)) {
					failure(describeFinding(rows, file, finding), HealthcheckSeverity.Error, finding.edits !== undefined);
				}
			});
		}
	},
	async fix(tree, { importAlias }) {
		if (skipReason(tree) || !(await hasMenuParts(tree, importAlias))) return false;
		await updateHelmCopies(tree, importAlias, 'dropdown-menu');

		visitMigratable(tree, MENUS['dropdown-menu'].mentions, (file, contents) => {
			const rewrites = rewritableMenus(contents, file, componentOf(tree, file));
			const fixed = applyEdits(contents, findMenuMigrations('dropdown-menu', contents, rewrites));
			if (fixed !== contents) tree.write(file, fixed);
		});
		return true;
	},
	prompt:
		'Would you like to write the dropdown menus whose template stands beside its button as 2.0 menus? The other menus stay findings. It also replaces the dropdown menu helm files you did not change.',
};
