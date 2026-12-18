import { type Injector, type Provider, type Signal, computed, inject, runInInjectionContext } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import {
	type BrnOwnerRemoved,
	BrnPopover,
	type BrnPopoverBehavior,
	type BrnPopoverContainer,
} from '@spartan-ng/brain/popover-next';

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
	readonly dialogRole: BrnDialogRole;
	readonly closeOnNavigation: boolean;
	readonly container: BrnPopoverContainer;
	readonly triggerRemoved: BrnDialogTriggerRemoved;
}

export const BRN_DIALOG_DEFAULTS: BrnDialogConfig = {
	modal: true,
	closeOnEscape: true,
	disablePointerDismissal: false,
	dialogRole: 'dialog',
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

export interface BrnDialogInputs {
	disablePointerDismissal(): boolean | undefined;
	closeOnEscape(): boolean | undefined;
	dialogRole(): BrnDialogRole | undefined;
	triggerRemoved(): BrnDialogTriggerRemoved | undefined;
}

export interface BrnDialogSettings {
	readonly modal: Signal<boolean | 'trap-focus'>;
	readonly disablePointerDismissal: Signal<boolean>;
	readonly closeOnEscape: Signal<boolean>;
	readonly dialogRole: Signal<BrnDialogRole>;
	readonly triggerRemoved: Signal<BrnDialogTriggerRemoved>;
}

export function injectBrnDialogSettings(inputs: BrnDialogInputs): BrnDialogSettings {
	const config = injectBrnDialogConfig();
	return {
		modal: inject(BrnPopover).activeModal,
		disablePointerDismissal: computed(() => inputs.disablePointerDismissal() ?? config.disablePointerDismissal),
		closeOnEscape: computed(() => inputs.closeOnEscape() ?? config.closeOnEscape),
		dialogRole: computed(() => inputs.dialogRole() ?? config.dialogRole),
		triggerRemoved: computed(() => inputs.triggerRemoved() ?? config.triggerRemoved),
	};
}
