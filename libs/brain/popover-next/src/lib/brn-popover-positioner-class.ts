import { InjectionToken, type Provider, inject } from '@angular/core';

export const BRN_POPOVER_POSITIONER_CLASS = new InjectionToken<string>('BrnPopoverPositionerClass');

export function provideBrnPopoverPositionerClass(positionerClass: string): Provider {
	return { provide: BRN_POPOVER_POSITIONER_CLASS, useValue: positionerClass };
}

export function injectBrnPopoverPositionerClass(): string {
	return inject(BRN_POPOVER_POSITIONER_CLASS, { optional: true, self: true }) ?? '';
}
