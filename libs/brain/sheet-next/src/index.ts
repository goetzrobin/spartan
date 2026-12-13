import {
	BrnSheet,
	BrnSheetClose,
	BrnSheetContent,
	BrnSheetDescription,
	BrnSheetPortal,
	BrnSheetTitle,
	BrnSheetTrigger,
} from './lib/brn-sheet';

export {
	BrnPopoverHandle as BrnSheetHandle,
	createBrnPopoverHandle as createBrnSheetHandle,
} from '@spartan-ng/brain/popover-next';
export {
	BrnSheet,
	BrnSheetClose,
	BrnSheetContent,
	BrnSheetDescription,
	BrnSheetPortal,
	BrnSheetTitle,
	BrnSheetTrigger,
	provideBrnSheetBackdrop,
} from './lib/brn-sheet';

export const BrnSheetImports = [
	BrnSheet,
	BrnSheetTrigger,
	BrnSheetPortal,
	BrnSheetContent,
	BrnSheetClose,
	BrnSheetTitle,
	BrnSheetDescription,
] as const;

export type { BrnPopoverChangeDetails as BrnSheetChangeDetails } from '@spartan-ng/brain/popover-next';
