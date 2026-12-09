import { InjectionToken, type Signal } from '@angular/core';

export interface BrnToggleGroupRef {
	readonly disabled: Signal<boolean>;
	pressed(value: unknown): boolean;
	releasable(value: unknown): boolean;
	propose(value: unknown, pressed: boolean, cause: Event | null): boolean;
	valuelessItemAdded(): void;
}

export const BRN_TOGGLE_GROUP = new InjectionToken<BrnToggleGroupRef>('BrnToggleGroup');
