import { BrnHoverCard } from './lib/brn-hover-card';
import {
	BrnHoverCardArrow,
	BrnHoverCardBackdrop,
	BrnHoverCardPopup,
	BrnHoverCardPortal,
} from './lib/brn-hover-card-parts';
import { BrnHoverCardTrigger } from './lib/brn-hover-card-trigger';
import { BrnHoverCardViewport, BrnHoverCardViewportContent } from './lib/brn-hover-card-viewport';

export {
	BrnPopoverHandle as BrnHoverCardHandle,
	createBrnPopoverHandle as createBrnHoverCardHandle,
	type BrnPopoverChangeDetails as BrnHoverCardChangeDetails,
} from '@spartan-ng/brain/popover-next';
export { BrnHoverCard } from './lib/brn-hover-card';
export {
	BRN_HOVER_CARD_DEFAULTS,
	provideBrnHoverCardConfig,
	provideBrnHoverCardConfigLayer,
	type BrnHoverCardConfig,
	type BrnHoverCardSettings,
} from './lib/brn-hover-card-config';
export {
	BrnHoverCardArrow,
	BrnHoverCardBackdrop,
	BrnHoverCardPopup,
	BrnHoverCardPortal,
} from './lib/brn-hover-card-parts';
export { BrnHoverCardTrigger } from './lib/brn-hover-card-trigger';
export { BrnHoverCardViewport, BrnHoverCardViewportContent } from './lib/brn-hover-card-viewport';

export const BrnHoverCardImports = [
	BrnHoverCard,
	BrnHoverCardTrigger,
	BrnHoverCardPortal,
	BrnHoverCardPopup,
	BrnHoverCardArrow,
	BrnHoverCardBackdrop,
	BrnHoverCardViewport,
	BrnHoverCardViewportContent,
] as const;
