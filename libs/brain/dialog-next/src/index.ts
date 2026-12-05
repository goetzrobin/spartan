import {
	BrnDialog,
	BrnDialogClose,
	BrnDialogContent,
	BrnDialogDescription,
	BrnDialogPortal,
	BrnDialogTitle,
	BrnDialogTrigger,
} from './lib/brn-dialog';

export {
	BrnPopoverHandle as BrnDialogHandle,
	createBrnPopoverHandle as createBrnDialogHandle,
} from '@spartan-ng/brain/popover-next';
export {
	BrnDialog,
	BrnDialogClose,
	BrnDialogContent,
	BrnDialogDescription,
	BrnDialogPortal,
	BrnDialogTitle,
	BrnDialogTrigger,
	provideBrnDialogBackdrop,
} from './lib/brn-dialog';

export const BrnDialogImports = [
	BrnDialog,
	BrnDialogTrigger,
	BrnDialogPortal,
	BrnDialogContent,
	BrnDialogClose,
	BrnDialogTitle,
	BrnDialogDescription,
] as const;
