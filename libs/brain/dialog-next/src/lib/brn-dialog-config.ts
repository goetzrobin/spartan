import { InjectionToken, type Injector, type Provider, inject } from '@angular/core';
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

const BRN_DIALOG_CONFIG = new InjectionToken<BrnDialogConfig>('BrnDialogConfig', {
	providedIn: 'root',
	factory: () => BRN_DIALOG_DEFAULTS,
});

export function provideBrnDialogConfig(config: Partial<BrnDialogConfig>): Provider {
	return {
		provide: BRN_DIALOG_CONFIG,
		useFactory: () => ({
			...(inject(BRN_DIALOG_CONFIG, { skipSelf: true, optional: true }) ?? BRN_DIALOG_DEFAULTS),
			...config,
		}),
	};
}

export function injectBrnDialogConfig(): BrnDialogConfig {
	return inject(BRN_DIALOG_CONFIG);
}

export function brnDialogConfigOf(injector: Injector): BrnDialogConfig {
	return injector.get(BRN_DIALOG_CONFIG);
}
