import {
	BrnAlertDialog,
	BrnAlertDialogClose,
	BrnAlertDialogContent,
	BrnAlertDialogDescription,
	BrnAlertDialogPortal,
	BrnAlertDialogTitle,
	BrnAlertDialogTrigger,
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
] as const;
