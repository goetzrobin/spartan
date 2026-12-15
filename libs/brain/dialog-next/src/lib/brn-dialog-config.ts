import { type Injector, type Provider, runInInjectionContext } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import type { BrnOwnerRemoved, BrnPopoverBehavior, BrnPopoverContainer } from '@spartan-ng/brain/popover-next';

export type BrnDialogRole = ReturnType<BrnPopoverBehavior['role']>;

export type BrnDialogTriggerRemoved = Exclude<BrnOwnerRemoved, 'follow-origin'>;

export function brnDialogOwnerRemoved(removed: BrnDialogTriggerRemoved): BrnOwnerRemoved {
	switch (removed) {
		case 'keep': {
			return 'keep';
		}
		case 'close': {
			return 'follow-origin';
		}
	}
}

export interface BrnDialogConfig {
	readonly modal: boolean | 'trap-focus';
	readonly closeOnEscape: boolean;
	readonly disablePointerDismissal: boolean;
	readonly role: BrnDialogRole;
	readonly closeOnNavigation: boolean;
	readonly container: BrnPopoverContainer;
	readonly triggerRemoved: BrnDialogTriggerRemoved;
}

export const BRN_DIALOG_DEFAULTS: BrnDialogConfig = {
	modal: true,
	closeOnEscape: true,
	disablePointerDismissal: false,
	role: 'dialog',
	closeOnNavigation: true,
	container: null,
	triggerRemoved: 'keep',
};

const dialogConfig = brnConfig<BrnDialogConfig>('BrnDialogConfig', BRN_DIALOG_DEFAULTS);

export function provideBrnDialogConfig(config: Partial<BrnDialogConfig>): Provider {
	return dialogConfig.provide(config);
}

export function injectBrnDialogConfig(): BrnDialogConfig {
	return dialogConfig.inject();
}

export function brnDialogConfigOf(injector: Injector): BrnDialogConfig {
	return runInInjectionContext(injector, injectBrnDialogConfig);
}
