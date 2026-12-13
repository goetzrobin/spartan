import {
	BrnAlertDialog,
	BrnAlertDialogClose,
	BrnAlertDialogContent,
	BrnAlertDialogDescription,
	BrnAlertDialogPortal,
	BrnAlertDialogTitle,
	BrnAlertDialogTrigger,
	BrnAlertDialogViewport,
} from './lib/brn-alert-dialog';

export {
	BrnPopoverHandle as BrnAlertDialogHandle,
	createBrnPopoverHandle as createBrnAlertDialogHandle,
} from '@spartan-ng/brain/popover-next';
export {
	BrnAlertDialog,
	BrnAlertDialogClose,
	BrnAlertDialogContent,
	BrnAlertDialogDescription,
	BrnAlertDialogPortal,
	BrnAlertDialogTitle,
	BrnAlertDialogTrigger,
	BrnAlertDialogViewport,
	provideBrnAlertDialogBackdrop,
} from './lib/brn-alert-dialog';

export const BrnAlertDialogImports = [
	BrnAlertDialog,
	BrnAlertDialogTrigger,
	BrnAlertDialogPortal,
	BrnAlertDialogContent,
	BrnAlertDialogClose,
	BrnAlertDialogTitle,
	BrnAlertDialogDescription,
	BrnAlertDialogViewport,
] as const;

export type { BrnPopoverChangeDetails as BrnAlertDialogChangeDetails } from '@spartan-ng/brain/popover-next';
