export const FLOATING_UI = '@floating-ui/dom';

/**
 * The 2.x brain libraries that place a popup or build on one that does. They import floating-ui, which brain
 * declares as an optional peer, so no package manager installs or asks for it.
 */
export const BRAIN_WITH_FLOATING_UI = [
	'alert-dialog',
	'autocomplete',
	'combobox',
	'context-menu',
	'date-picker',
	'dialog',
	'drawer',
	'hover-card',
	'menu',
	'menubar',
	'navigation-menu',
	'popover',
	'select',
	'sheet',
	'toast',
	'tooltip',
] as const;

/** The helm libraries on them: helm has the names of brain, and the dropdown menu is the helm of the menu. */
export const HELM_WITH_FLOATING_UI: readonly string[] = [...BRAIN_WITH_FLOATING_UI, 'dropdown-menu'];
