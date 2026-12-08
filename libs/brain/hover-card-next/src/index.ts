import { BrnPopoverViewport } from '@spartan-ng/brain/popover-next';
import { BrnHoverCard } from './lib/brn-hover-card';
import {
	BrnHoverCardArrow,
	BrnHoverCardBackdrop,
	BrnHoverCardContent,
	BrnHoverCardPortal,
} from './lib/brn-hover-card-parts';
import { BrnHoverCardTrigger } from './lib/brn-hover-card-trigger';

export {
	BrnPopoverHandle as BrnHoverCardHandle,
	BrnPopoverViewport as BrnHoverCardViewport,
	createBrnPopoverHandle as createBrnHoverCardHandle,
} from '@spartan-ng/brain/popover-next';
export { BrnHoverCard } from './lib/brn-hover-card';
export {
	BRN_HOVER_CARD_DEFAULTS,
	injectBrnHoverCardConfig,
	provideBrnHoverCardConfig,
	type BrnHoverCardConfig,
} from './lib/brn-hover-card-config';
export {
	BrnHoverCardArrow,
	BrnHoverCardBackdrop,
	BrnHoverCardContent,
	BrnHoverCardPortal,
} from './lib/brn-hover-card-parts';
export { BrnHoverCardTrigger } from './lib/brn-hover-card-trigger';

export const BrnHoverCardImports = [
	BrnHoverCard,
	BrnHoverCardTrigger,
	BrnHoverCardPortal,
	BrnHoverCardContent,
	BrnHoverCardArrow,
	BrnHoverCardBackdrop,
	BrnPopoverViewport,
] as const;
