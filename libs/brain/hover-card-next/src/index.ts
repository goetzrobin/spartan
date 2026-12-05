import { BrnHoverCard } from './lib/brn-hover-card';
import { BrnHoverCardArrow, BrnHoverCardContent, BrnHoverCardPortal } from './lib/brn-hover-card-parts';
import { BrnHoverCardTrigger } from './lib/brn-hover-card-trigger';

export {
	BrnPopoverHandle as BrnHoverCardHandle,
	createBrnPopoverHandle as createBrnHoverCardHandle,
} from '@spartan-ng/brain/popover-next';
export { BrnHoverCard } from './lib/brn-hover-card';
export { BrnHoverCardArrow, BrnHoverCardContent, BrnHoverCardPortal } from './lib/brn-hover-card-parts';
export { BrnHoverCardTrigger } from './lib/brn-hover-card-trigger';

export const BrnHoverCardImports = [
	BrnHoverCard,
	BrnHoverCardTrigger,
	BrnHoverCardPortal,
	BrnHoverCardContent,
	BrnHoverCardArrow,
] as const;
