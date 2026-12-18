import {
	BrnAlertDialog,
	BrnAlertDialogClose,
	BrnAlertDialogDescription,
	BrnAlertDialogPopup,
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
	BrnAlertDialogDescription,
	BrnAlertDialogPopup,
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
	BrnAlertDialogPopup,
	BrnAlertDialogClose,
	BrnAlertDialogTitle,
	BrnAlertDialogDescription,
	BrnAlertDialogViewport,
] as const;

export type { BrnPopoverChangeDetails as BrnAlertDialogChangeDetails } from '@spartan-ng/brain/popover-next';
