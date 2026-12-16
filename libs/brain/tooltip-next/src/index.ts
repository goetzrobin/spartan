import { BrnTooltip } from './lib/brn-tooltip';
import {
	BrnTooltipArrow,
	BrnTooltipPopup,
	BrnTooltipPortal,
	BrnTooltipViewport,
	BrnTooltipViewportContent,
} from './lib/brn-tooltip-parts';
import { BrnTooltipTrigger } from './lib/brn-tooltip-trigger';

export {
	BrnPopoverHandle as BrnTooltipHandle,
	createBrnPopoverHandle as createBrnTooltipHandle,
} from '@spartan-ng/brain/popover-next';
export { BrnTooltip } from './lib/brn-tooltip';
export type { BrnTooltipCursorAxis } from './lib/brn-tooltip-cursor';
export type { BrnTooltipChangeDetails, BrnTooltipChangeReason, BrnTooltipInstant } from './lib/brn-tooltip-model';
export {
	BrnTooltipArrow,
	BrnTooltipPopup,
	BrnTooltipPortal,
	BrnTooltipViewport,
	BrnTooltipViewportContent,
} from './lib/brn-tooltip-parts';
export { BrnTooltipTrigger } from './lib/brn-tooltip-trigger';
export {
	BRN_TOOLTIP_DEFAULTS,
	provideBrnTooltipConfig,
	provideBrnTooltipConfigLayer,
	provideBrnTooltipGroup,
	type BrnTooltipConfig,
	type BrnTooltipSettings,
	type BrnTooltipTriggerSettings,
} from './lib/brn-tooltip.token';

export const BrnTooltipImports = [
	BrnTooltip,
	BrnTooltipTrigger,
	BrnTooltipPortal,
	BrnTooltipPopup,
	BrnTooltipArrow,
	BrnTooltipViewport,
	BrnTooltipViewportContent,
] as const;
