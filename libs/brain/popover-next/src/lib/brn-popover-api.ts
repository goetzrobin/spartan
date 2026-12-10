import type { Signal } from '@angular/core';
import type { BrnPopoverInput, BrnPopoverReason, BrnPopoverState, BrnTriggerId } from './model/brn-popover-model';
import type { BrnPlacement } from './positioning/brn-placement';
import type { BrnPopoverSettings } from './settings/brn-popover-settings';

export type BrnPopoverSettingSignals = {
	readonly [Key in keyof BrnPopoverSettings]: Signal<BrnPopoverSettings[Key]>;
};

export interface BrnPopoverApi {
	readonly state: Signal<BrnPopoverState>;
	readonly isOpen: Signal<boolean>;
	readonly reason: Signal<BrnPopoverReason | null>;
	readonly settings: BrnPopoverSettingSignals;
	readonly placement: Signal<BrnPlacement | null>;
	open(): void;
	close(): void;
	unmount(): void;
}

export type BrnFinalFocus =
	boolean | HTMLElement | null | ((reason: BrnPopoverReason) => HTMLElement | boolean | null | undefined);

export type BrnInitialFocus =
	boolean | HTMLElement | null | ((input: BrnPopoverInput | null) => HTMLElement | boolean | null | undefined | void);

export interface BrnPopoverChangeDetails {
	readonly open: boolean;
	readonly reason: BrnPopoverReason;
	readonly trigger: BrnTriggerId | null;
	cancel(): void;
	allowPropagation(): void;
	preventUnmountOnClose(): void;
}

export interface BrnPopoverPortalContext<TContext extends object, TPayload = unknown> {
	readonly $implicit: TContext & { readonly close: (result?: unknown) => void; readonly payload: TPayload | null };
}

export type BrnPopoverContainer = HTMLElement | ShadowRoot | string | null;
