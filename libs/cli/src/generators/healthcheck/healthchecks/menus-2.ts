import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import contextMenuMap from '../migrations/context-menu-1x.json';
import dropdownMenuMap from '../migrations/dropdown-menu-1x.json';
import menubarMap from '../migrations/menubar-1x.json';
import {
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
import { lineOf, scanTemplateTags, type TemplateAttribute, type TemplateTag } from '../utils/template-tags';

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
];

interface Use {
	row: string;
	offset: number;
	found: string;
}

/**
 * Lists what a person changes in a dropdown menu, context menu or menubar of 1.x. The health check changes nothing
 * itself: a 1.x menu is a template, and its content moves into the menu as one structure.
 */
export function findMenuMigrations(component: MenuComponent, text: string): MigrationFinding[] {
	const menu = MENUS[component];
	const tags = scanTemplateTags(text);
	const triggers = tags.filter((tag) => hasAttribute(tag, menu.trigger));
	const uses = [
		...triggers.flatMap((tag) => triggerUses(menu, text, tag)),
		...menuTemplates(menu, text, tags, triggers).flatMap((parts) => counted(parts.flatMap(partUses))),
		...symbolUses(menu, text),
	];
	if (triggers.length > 0) {
		for (const use of text.matchAll(new RegExp(`\\[data-slot[~|^$*]?=["']?${menu.slots}["']?\\]`, 'g'))) {
			uses.push({ row: 'attr-data-slot', offset: use.index, found: use[0] });
		}
	}
	return uses
		.filter(({ row }) => (menu.rows.get(row)?.by ?? 'nothing') !== 'nothing')
		.sort((a, b) => a.offset - b.offset)
		.map(({ row, offset, found }) => ({ row, line: lineOf(text, offset), found }));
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
	const opens = (tag: TemplateTag, name: string) =>
		tag.attributes.filter((attribute) => attribute.name === name).map(({ value }) => value ?? '');
	const names = new Set(triggers.flatMap((tag) => opens(tag, menu.trigger)));
	const templates: TemplateTag[][] = [];
	// A Set visits the names that are added while it is read, so this follows submenus of submenus.
	for (const name of names) {
		const template = tags.find(
			(tag) => tag.name === 'ng-template' && tag.attributes.some((ref) => ref.kind === 'ref' && ref.name === name),
		);
		if (template === undefined) continue;
		const start = openTagEnd(text, template);
		const end = closeTagStart(text, template);
		const parts = tags.filter((tag) => tag.start > start && tag.start < end);
		templates.push(parts);
		for (const part of parts) for (const submenu of opens(part, SUB_TRIGGER)) names.add(submenu);
	}
	return templates;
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

export const menus2Healthcheck: Healthcheck = {
	name: 'Menus 2.0',
	detect(tree, failure, skip) {
		const reason = skipReason(tree);
		if (reason) return skip(reason);

		for (const component of ['context-menu', 'dropdown-menu', 'menubar'] as const) {
			const { rows, mentions } = MENUS[component];
			visitMigratable(tree, mentions, (file, contents) => {
				for (const finding of findMenuMigrations(component, contents)) {
					failure(describeFinding(rows, file, finding), HealthcheckSeverity.Error, false);
				}
			});
		}
	},
};
