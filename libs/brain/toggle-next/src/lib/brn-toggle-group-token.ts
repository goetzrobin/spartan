import { InjectionToken, type Signal } from '@angular/core';

export interface BrnToggleGroupMember {
	groupDisabledChanged(disabled: boolean): void;
}

export interface BrnToggleGroupRef {
	readonly disabled: Signal<boolean>;
	memberAdded(member: BrnToggleGroupMember): void;
	memberRemoved(member: BrnToggleGroupMember): void;
	pressed(value: unknown): boolean;
	releasable(value: unknown): boolean;
	propose(value: unknown, pressed: boolean, cause: Event | null, settle: (taken: boolean) => void): void;
	valuelessItemAdded(): void;
}

export const BRN_TOGGLE_GROUP = new InjectionToken<BrnToggleGroupRef>('BrnToggleGroup');
