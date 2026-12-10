export const BRN_POPOVER_SECOND_VIEWPORT =
	'BrnPopover: a popover takes one viewport. ' +
	'A second viewport would size the same content twice. ' +
	'Fix: remove the second `brnPopoverViewport`.';

export const BRN_POPOVER_SECOND_PORTAL =
	'BrnPopover: a popover takes one *brnPopoverPortal. ' +
	'The content is rendered in one place. ' +
	'Fix: remove the second `*brnPopoverPortal`.';

export function brnPopoverForeignLayerMessage(layer: string): string {
	return (
		`BrnPopover: ${layer} passes settings to injectBrnPopover() but is not a directive on the popover's own element, created with it. ` +
		'Only the directives created with the popover may configure it. ' +
		`Fix: call \`injectBrnPopover()\` without settings in ${layer}.`
	);
}

export function brnPopoverOffsetMessage(name: string, value: number): string {
	return (
		`BrnPopover: the ${name} function must return a number of pixels, got ${String(value)}. ` +
		'The popover is positioned in pixels. ' +
		`Fix: return a finite number from the \`${name}\` function.`
	);
}
