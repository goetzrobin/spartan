import { HlmDialog, HlmDialogPortal, HlmDialogTrigger } from './lib/hlm-dialog';
import { HlmDialogContent } from './lib/hlm-dialog-content';
import {
	HlmDialogClose,
	HlmDialogDescription,
	HlmDialogFooter,
	HlmDialogHeader,
	HlmDialogTitle,
} from './lib/hlm-dialog-parts';

export * from './lib/hlm-dialog';
export * from './lib/hlm-dialog-content';
export * from './lib/hlm-dialog-parts';
export * from './lib/hlm-dialog.service';

export const HlmDialogImports = [
	HlmDialog,
	HlmDialogTrigger,
	HlmDialogPortal,
	HlmDialogContent,
	HlmDialogHeader,
	HlmDialogFooter,
	HlmDialogTitle,
	HlmDialogDescription,
	HlmDialogClose,
] as const;
