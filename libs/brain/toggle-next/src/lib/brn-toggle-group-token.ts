import { InjectionToken } from '@angular/core';
import type { BrnFormControlSettle } from '@spartan-ng/brain/form-control-next';

export interface BrnToggleGroupMember {
	groupDisabledChanged(disabled: boolean): void;
}

export interface BrnToggleGroupRef {
	memberAdded(member: BrnToggleGroupMember): void;
	memberRemoved(member: BrnToggleGroupMember): void;
	pressed(value: unknown): boolean;
	releasable(value: unknown): boolean;
	propose(value: unknown, pressed: boolean, cause: Event, settle: BrnFormControlSettle): void;
	valuelessItemAdded(): void;
}

export const BRN_TOGGLE_GROUP = new InjectionToken<BrnToggleGroupRef>('BrnToggleGroup');
