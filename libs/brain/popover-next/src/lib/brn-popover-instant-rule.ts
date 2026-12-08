import { InjectionToken, type Provider, inject } from '@angular/core';
import type { BrnInstantRule } from './model/brn-popover-model';

export const BRN_POPOVER_INSTANT_RULE = new InjectionToken<BrnInstantRule>('BrnPopoverInstantRule');

export function provideBrnPopoverInstantRule(rule: BrnInstantRule): Provider {
	return { provide: BRN_POPOVER_INSTANT_RULE, useValue: rule };
}

export function injectBrnPopoverInstantRule(): BrnInstantRule {
	return inject(BRN_POPOVER_INSTANT_RULE);
}
