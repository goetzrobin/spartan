import {
	BrnDialog,
	BrnDialogClose,
	BrnDialogContent,
	BrnDialogDescription,
	BrnDialogPortal,
	BrnDialogTitle,
	BrnDialogTrigger,
	BrnDialogViewport,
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
	BrnDialogViewport,
	provideBrnDialogBackdrop,
} from './lib/brn-dialog';
export {
	BRN_DIALOG_DEFAULTS,
	injectBrnDialogConfig,
	provideBrnDialogConfig,
	type BrnDialogConfig,
	type BrnDialogRole,
	type BrnDialogTriggerRemoved,
} from './lib/brn-dialog-config';
export {
	BRN_DIALOG_BACKDROP_DEFAULTS,
	BrnDialogNesting,
	BrnDialogNestingHooks,
	provideBrnDialogNestedBackdrop,
	provideBrnDialogPopover,
	type BrnDialogBackdropOptions,
} from './lib/brn-dialog-nesting';

export {
	BRN_DIALOG_CONTEXT,
	BrnDialogRef,
	injectBrnDialogContext,
	injectBrnDialogRef,
	type BrnDialogContext,
} from './lib/brn-dialog-ref';
export {
	BRN_DIALOG_HOST_DATA,
	BrnDialogHost,
	BrnDialogOutlet,
	BrnDialogService,
	brnFinishUnopenedDialog,
	type BrnDialogHostData,
	type BrnDialogServiceOptions,
} from './lib/brn-dialog.service';

export const BrnDialogImports = [
	BrnDialog,
	BrnDialogTrigger,
	BrnDialogPortal,
	BrnDialogContent,
	BrnDialogClose,
	BrnDialogTitle,
	BrnDialogDescription,
	BrnDialogViewport,
] as const;

export type { BrnPopoverChangeDetails as BrnDialogChangeDetails } from '@spartan-ng/brain/popover-next';
