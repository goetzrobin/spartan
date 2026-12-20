import { InjectionToken, type Provider, type Signal, computed, inject } from '@angular/core';
import { type BrnPopoverInstant, brnPopoverInstant } from './model/brn-popover-derived';
import type { BrnInstantRule, BrnPopoverState } from './model/brn-popover-model';

export const BRN_POPOVER_INSTANT_RULE = new InjectionToken<BrnInstantRule>('BrnPopoverInstantRule');

export function provideBrnPopoverInstantRule(rule: BrnInstantRule): Provider {
	return { provide: BRN_POPOVER_INSTANT_RULE, useValue: rule };
}

export function injectBrnPopoverInstantRule(
	from: { readonly skipSelf: boolean } = { skipSelf: false },
): BrnInstantRule {
	const rule = inject(BRN_POPOVER_INSTANT_RULE, { optional: true, skipSelf: from.skipSelf });
	if (rule === null) {
		throw new Error(
			'BrnPopover: no instant rule is provided. ' +
				'The popover cannot tell when to open without its animation. ' +
				'Fix: import `BrnPopoverRoot` or `BrnPopoverImports` where BrnPopover is used, ' +
				'or provide one with `provideBrnPopoverInstantRule()`.',
		);
	}
	return rule;
}

export const BRN_BARE_POPOVER_INSTANT_RULE: BrnInstantRule = 'press-popup';

export function injectBrnPopoverPopupInstantRule(): BrnInstantRule {
	return inject(BRN_POPOVER_INSTANT_RULE, { optional: true }) ?? BRN_BARE_POPOVER_INSTANT_RULE;
}

export function injectBrnPopoverInstant(state: Signal<BrnPopoverState>): Signal<BrnPopoverInstant | null> {
	const rule = injectBrnPopoverPopupInstantRule();
	return computed(() => brnPopoverInstant(state(), rule));
}
